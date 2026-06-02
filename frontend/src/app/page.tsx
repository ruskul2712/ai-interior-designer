import Link from "next/link"
import { ArrowRight, Sparkles, Upload, Palette, MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"

const features = [
  {
    icon: Upload,
    title: "Upload Your Room",
    description:
      "Simply upload a photo of any room. Our AI analyzes the space, lighting, and existing elements.",
  },
  {
    icon: Sparkles,
    title: "AI Generates Designs",
    description:
      "Choose your style, budget, and color palette. Get multiple stunning design variants instantly.",
  },
  {
    icon: Palette,
    title: "Explore Styles",
    description:
      "From Scandinavian minimalism to luxury loft — discover the perfect aesthetic for your space.",
  },
  {
    icon: MessageSquare,
    title: "AI Consultant",
    description:
      "Chat with your personal AI interior consultant. Get expert advice tailored to your project.",
  },
]

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <span className="text-xs font-bold text-primary-foreground">AI</span>
            </div>
            <span className="font-semibold">Interior Designer</span>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild>
              <Link href="/register">Get started free</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="container py-24 text-center">
          <Badge variant="secondary" className="mb-4">
            Powered by GPT-4 Vision & DALL·E 3
          </Badge>
          <h1 className="text-5xl font-bold tracking-tight mb-6 max-w-3xl mx-auto leading-tight">
            Redesign Your Space with{" "}
            <span className="bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
              AI Interior Design
            </span>
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Upload a photo of any room and get multiple professional design concepts
            in seconds. Choose your style, set your budget, and transform your home.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Button size="lg" asChild>
              <Link href="/register">
                Start designing for free
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/gallery">View examples</Link>
            </Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Free plan includes 3 AI generations. No credit card required.
          </p>
        </section>

        {/* Features */}
        <section className="container py-20 border-t">
          <h2 className="text-3xl font-bold text-center mb-12">
            Everything you need to design your dream space
          </h2>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, description }) => (
              <Card key={title} className="text-center">
                <CardContent className="pt-8 pb-6">
                  <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">{title}</h3>
                  <p className="text-sm text-muted-foreground">{description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Pricing CTA */}
        <section className="container py-20 text-center border-t">
          <h2 className="text-3xl font-bold mb-4">Simple, transparent pricing</h2>
          <p className="text-muted-foreground mb-8">
            Start free, upgrade when you need more.
          </p>
          <div className="grid gap-6 max-w-2xl mx-auto md:grid-cols-2">
            <Card>
              <CardContent className="pt-6">
                <h3 className="text-xl font-bold mb-2">Free</h3>
                <p className="text-3xl font-bold mb-4">$0</p>
                <ul className="text-sm text-muted-foreground space-y-2 mb-6 text-left">
                  <li>✓ 3 AI generations</li>
                  <li>✓ All design styles</li>
                  <li>✓ AI consultant chat</li>
                  <li>✓ Project storage</li>
                </ul>
                <Button className="w-full" variant="outline" asChild>
                  <Link href="/register">Get started</Link>
                </Button>
              </CardContent>
            </Card>
            <Card className="border-primary">
              <CardContent className="pt-6">
                <Badge className="mb-2">Most Popular</Badge>
                <h3 className="text-xl font-bold mb-2">Pro</h3>
                <p className="text-3xl font-bold mb-4">
                  $19<span className="text-sm font-normal text-muted-foreground">/mo</span>
                </p>
                <ul className="text-sm text-muted-foreground space-y-2 mb-6 text-left">
                  <li>✓ Unlimited generations</li>
                  <li>✓ All design styles</li>
                  <li>✓ Priority AI processing</li>
                  <li>✓ HD image downloads</li>
                  <li>✓ Advanced AI consultant</li>
                </ul>
                <Button className="w-full" asChild>
                  <Link href="/register">Start Pro trial</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <footer className="border-t py-8">
        <div className="container flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <p>© 2024 AI Interior Designer. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
            <Link href="/terms" className="hover:text-foreground">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
