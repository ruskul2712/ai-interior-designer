from __future__ import annotations

import re
import structlog
from openai import OpenAI, OpenAIError

from app.core.config import settings
from app.models.generation import BudgetRange, DesignStyle
from app.models.project import RoomType

logger = structlog.get_logger()

STYLE_DESCRIPTIONS: dict[str, str] = {
    DesignStyle.MODERN: "modern contemporary interior, clean lines, neutral palette, sleek furniture, open space",
    DesignStyle.SCANDINAVIAN: "Scandinavian minimalist interior, light wood, white walls, cozy textiles, functional simplicity",
    DesignStyle.LOFT: "industrial loft interior, exposed brick, metal accents, open floor plan, Edison bulbs, raw materials",
    DesignStyle.CLASSIC: "classic traditional interior, rich wood tones, elegant furniture, ornate details, warm lighting",
    DesignStyle.MINIMALIST: "ultra-minimalist interior, bare essentials only, monochromatic, hidden storage, zen aesthetic",
    DesignStyle.BOHEMIAN: "bohemian eclectic interior, layered textiles, plants, warm colors, global patterns, artful clutter",
    DesignStyle.INDUSTRIAL: "industrial chic interior, steel beams, concrete, dark palette, factory-style lighting, urban feel",
    DesignStyle.ART_DECO: "Art Deco interior, geometric patterns, gold accents, velvet upholstery, glamorous luxury",
    DesignStyle.OTHER: "elegant contemporary interior design",
}

BUDGET_DESCRIPTIONS: dict[str, str] = {
    BudgetRange.LOW: "budget-friendly affordable furnishings from IKEA and similar stores",
    BudgetRange.MEDIUM: "mid-range quality furniture and decor, good value",
    BudgetRange.HIGH: "high-end premium furniture brands, quality materials",
    BudgetRange.LUXURY: "ultra-luxury designer furniture, bespoke pieces, finest materials",
}

ROOM_TYPE_DESCRIPTIONS: dict[str, str] = {
    RoomType.LIVING_ROOM: "living room",
    RoomType.BEDROOM: "bedroom",
    RoomType.KITCHEN: "kitchen",
    RoomType.BATHROOM: "bathroom",
    RoomType.OFFICE: "home office",
    RoomType.DINING_ROOM: "dining room",
    RoomType.HALLWAY: "hallway / entryway",
    RoomType.OTHER: "room",
}


class AIService:
    def __init__(self) -> None:
        if not settings.OPENAI_API_KEY:
            raise RuntimeError("OPENAI_API_KEY is not configured")
        self._client = OpenAI(api_key=settings.OPENAI_API_KEY)

    def analyze_room_and_build_prompt(
        self,
        image_url: str | None,
        style: str,
        budget: str,
        color_palette: str | None,
        room_type: str,
        custom_prompt: str | None = None,
    ) -> str:
        style_desc = STYLE_DESCRIPTIONS.get(style, STYLE_DESCRIPTIONS[DesignStyle.OTHER])
        budget_desc = BUDGET_DESCRIPTIONS.get(budget, BUDGET_DESCRIPTIONS[BudgetRange.MEDIUM])
        room_desc = ROOM_TYPE_DESCRIPTIONS.get(room_type, "room")

        color_instruction = (
            f"Color palette: {color_palette}. " if color_palette else ""
        )
        custom_instruction = (
            f"Additional requirements: {custom_prompt}. " if custom_prompt else ""
        )

        if image_url:
            room_analysis = self._analyze_room_image(image_url, room_type)
        else:
            room_analysis = f"a {room_desc} that needs redesigning"

        prompt = (
            f"Professional interior design photograph of a beautifully redesigned {room_desc}. "
            f"Style: {style_desc}. "
            f"Furnishings: {budget_desc}. "
            f"{color_instruction}"
            f"{custom_instruction}"
            f"Room context: {room_analysis}. "
            f"The space is well-lit, staged for a luxury real estate listing. "
            f"Photorealistic, architectural photography, 8K resolution, wide-angle lens, "
            f"sharp focus, professional lighting. "
            f"No people, no text, no watermarks."
        )

        # DALL-E 3 has a 4000 char limit
        return prompt[:3900]

    def generate_image(self, prompt: str) -> str:
        """Call DALL-E 3 and return the generated image URL."""
        logger.info("Calling DALL-E 3", prompt_length=len(prompt))
        response = self._client.images.generate(
            model="dall-e-3",
            prompt=prompt,
            size="1024x1024",
            quality="standard",
            n=1,
        )
        url = response.data[0].url
        if not url:
            raise RuntimeError("DALL-E 3 returned no image URL")
        return url

    def chat_with_consultant(
        self,
        project_name: str,
        room_type: str,
        project_description: str | None,
        history: list[dict],
        new_message: str,
        image_url: str | None = None,
        is_first_message: bool = False,
    ) -> tuple[str, int]:
        """Call GPT-4o as an interior design consultant."""
        room_desc = ROOM_TYPE_DESCRIPTIONS.get(room_type, "room")
        desc_line = f"\nProject description: {project_description}" if project_description else ""

        system_prompt = (
            f"You are an expert interior design consultant helping a client redesign their {room_desc}.\n"
            f"Project: {project_name}{desc_line}\n\n"
            "Your role:\n"
            "- Provide expert, personalized interior design advice\n"
            "- Suggest furniture, colors, materials, and layouts with concrete examples\n"
            "- Give practical, actionable tips the client can act on immediately\n"
            "- Be specific — mention real product categories, brands, and approximate price ranges\n"
            "- Be warm, encouraging, and conversational\n"
            "- Keep responses focused and well-structured (use bullet points when listing options)\n"
            "- If the client shares a photo, analyze it and give specific feedback"
        )

        messages: list[dict] = [{"role": "system", "content": system_prompt}]

        # Inject history
        messages.extend(history)

        # Build the new user message (with optional vision on first message)
        if is_first_message and image_url:
            user_content: list[dict] | str = [
                {"type": "text", "text": new_message},
                {
                    "type": "image_url",
                    "image_url": {"url": image_url, "detail": "low"},
                },
            ]
        else:
            user_content = new_message

        messages.append({"role": "user", "content": user_content})

        try:
            response = self._client.chat.completions.create(
                model="gpt-4o",
                messages=messages,  # type: ignore[arg-type]
                max_tokens=800,
                temperature=0.7,
            )
            reply = response.choices[0].message.content or "I'm sorry, I couldn't generate a response."
            tokens = response.usage.total_tokens if response.usage else 0
            return reply, tokens
        except OpenAIError as e:
            logger.error("GPT-4o chat failed", error=str(e))
            return (
                "I'm sorry, I'm having trouble connecting right now. Please try again in a moment.",
                0,
            )

    def _analyze_room_image(self, image_url: str, room_type: str) -> str:
        """Use GPT-4o vision to briefly analyze the room."""
        room_desc = ROOM_TYPE_DESCRIPTIONS.get(room_type, "room")
        try:
            response = self._client.chat.completions.create(
                model="gpt-4o",
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {
                                "type": "text",
                                "text": (
                                    f"Briefly describe this {room_desc} in 1-2 sentences focusing on "
                                    f"size, natural light, and current layout. Be concise."
                                ),
                            },
                            {
                                "type": "image_url",
                                "image_url": {"url": image_url, "detail": "low"},
                            },
                        ],
                    }
                ],
                max_tokens=120,
            )
            return response.choices[0].message.content or f"a {room_desc}"
        except OpenAIError as e:
            logger.warning("GPT-4o vision failed, using fallback", error=str(e))
            return f"a {room_desc} with typical proportions and natural light"
