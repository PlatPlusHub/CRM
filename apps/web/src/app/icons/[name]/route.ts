import { appIcon } from "@/lib/app-icon";

// The icons the manifest and the head name. An iPhone or iPad rounds its own home-screen icon. A maskable icon fills the square and keeps the mark inside the safe zone.
const ICONS: Record<string, () => Response> = {
  "icon-192.png": () => appIcon(192, { rounded: true }),
  "icon-512.png": () => appIcon(512, { rounded: true }),
  "apple-180.png": () => appIcon(180),
  "maskable-512.png": () => appIcon(512, { scale: 0.9 }),
};

export function generateStaticParams() {
  return Object.keys(ICONS).map((name) => ({ name }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  return Object.hasOwn(ICONS, name) ? ICONS[name]() : new Response(null, { status: 404 });
}
