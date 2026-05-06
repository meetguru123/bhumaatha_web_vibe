import { AdminHeader } from "@/components/admin/admin-header";
import { Card, CardContent } from "@/components/ui/card";
import { ExternalLink, Bot } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default function ChatbotPage() {
  const flowiseUrl = process.env.NEXT_PUBLIC_FLOWISE_URL ?? "#";

  return (
    <>
      <AdminHeader title="Chatbot" subtitle="Manage the AI chatbot knowledge base via Flowise" />
      <main className="flex-1 p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <Bot className="h-10 w-10 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-1">Flowise RAG Chatbot</h3>
            <p className="text-sm text-muted-foreground max-w-sm mb-6">
              The chatbot is powered by Flowise + Supabase pgvector + Google Gemini.
              Add farming documents, wellness guides and seed-saving knowledge
              to the vector database through the Flowise admin.
            </p>
            <a
              href={flowiseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "default", className: "bg-green-700 hover:bg-green-800" })}
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Open Flowise Admin
            </a>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
