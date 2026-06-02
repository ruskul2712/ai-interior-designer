from __future__ import annotations

import io
import uuid

import httpx
import structlog

from app.workers.celery_app import celery_app

logger = structlog.get_logger()

GENERATION_VARIANTS = 2


@celery_app.task(
    bind=True,
    name="app.workers.tasks.generate_design",
    max_retries=2,
    default_retry_delay=30,
    acks_late=True,
)
def generate_design(self, generation_id: str) -> dict:
    """
    1. Load generation + project from DB
    2. Analyze room image with GPT-4o Vision
    3. Generate GENERATION_VARIANTS images with DALL-E 3
    4. Upload results to S3
    5. Mark generation completed
    """
    from app.db.session import SessionLocal
    from app.models.generation import Generation
    from app.services.ai_service import AIService
    from app.services.generation_service import GenerationService
    from app.services.storage_service import StorageService

    db = SessionLocal()
    gen_id = uuid.UUID(generation_id)

    try:
        logger.info("Starting generation task", generation_id=generation_id)

        gen = db.query(Generation).filter(Generation.id == gen_id).first()
        if not gen:
            logger.error("Generation not found", generation_id=generation_id)
            return {"status": "error", "detail": "not found"}

        # Mark processing
        GenService = GenerationService(db)
        GenService.mark_processing(gen_id)

        # Get first project image (if any)
        project = gen.project
        image_url: str | None = None
        if project.images:
            image_url = project.images[0].url

        # Build DALL-E prompt via GPT-4o vision
        ai = AIService()
        prompt = ai.analyze_room_and_build_prompt(
            image_url=image_url,
            style=gen.style.value,
            budget=gen.budget.value,
            color_palette=gen.color_palette,
            room_type=project.room_type.value,
            custom_prompt=gen.custom_prompt,
        )
        logger.info("Prompt built", generation_id=generation_id, prompt_length=len(prompt))

        # Generate images
        storage = StorageService()
        results: list[tuple[str, str]] = []

        for i in range(GENERATION_VARIANTS):
            logger.info("Generating variant", variant=i, generation_id=generation_id)
            dalle_url = ai.generate_image(prompt)

            # Download DALL-E image (temporary URL, expires after 1h)
            with httpx.Client(timeout=60) as client:
                resp = client.get(dalle_url)
                resp.raise_for_status()
                img_bytes = resp.content

            storage_key, public_url, _, _ = storage.upload_image(
                file_bytes=img_bytes,
                content_type="image/png",
                folder=f"generations/{generation_id}",
                original_filename=f"variant_{i}.png",
            )
            results.append((storage_key, public_url))
            logger.info("Variant uploaded", variant=i, url=public_url)

        GenService.mark_completed(gen_id, results)
        logger.info("Generation completed", generation_id=generation_id, variants=len(results))
        return {"status": "completed", "variants": len(results)}

    except Exception as exc:
        logger.error("Generation failed", generation_id=generation_id, error=str(exc))
        try:
            from app.services.generation_service import GenerationService
            GenerationService(db).mark_failed(gen_id, str(exc))
        except Exception:
            pass

        if self.request.retries < self.max_retries:
            raise self.retry(exc=exc)

        return {"status": "failed", "error": str(exc)}
    finally:
        db.close()
