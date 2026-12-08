import type { Metadata } from "next";
import { connection } from "next/server";
import { PageBuilder } from "@/components/page-builder/PageBuilder";
import { getPage } from "@/lib/cms";

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await getPage();
  return { title: page.title, description: page.description };
}

export default async function HomePage() {
  // Render per request so every response gets a fresh CSP nonce (see src/proxy.ts).
  await connection();
  const { blocks } = await getPage();

  return (
    <main>
      <PageBuilder blocks={blocks} />
    </main>
  );
}
