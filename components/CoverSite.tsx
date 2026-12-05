"use client";

/**
 * The disguise: an ordinary Ethiopian home-recipes site shown instead of Mela when disguise mode is
 * on. Her secret PIN typed into the recipe search unlocks Mela; the decoy PIN opens "My saved
 * recipes", which looks like a real personal page. Any other search behaves like a normal search.
 */
import { useEffect, useState } from "react";
import { useDisguise } from "@/lib/disguise";

type Recipe = { id: string; name: string; amharic: string; time: string; serves: string; blurb: string; ingredients: string[]; steps: string[] };

const recipes: Recipe[] = [
  {
    id: "shiro", name: "Shiro Wat", amharic: "ሽሮ ወጥ", time: "30 min", serves: "4",
    blurb: "Silky chickpea stew, the everyday comfort food of Ethiopian homes.",
    ingredients: ["1 cup shiro powder", "2 red onions, finely chopped", "3 cloves garlic", "3 tbsp oil or niter kibbeh", "1 tomato, grated", "3 cups hot water", "Salt to taste"],
    steps: ["Cook the onions slowly without oil until soft and dry.", "Add oil, garlic and tomato; cook 5 minutes.", "Whisk in the shiro with hot water a little at a time.", "Simmer 15 minutes, stirring, until smooth and glossy. Serve with injera."],
  },
  {
    id: "misir", name: "Misir Wat", amharic: "ምስር ወጥ", time: "45 min", serves: "4",
    blurb: "Red lentils simmered in berbere: warming, filling and simple.",
    ingredients: ["1½ cups red lentils, rinsed", "2 onions, chopped", "2 tbsp berbere", "3 tbsp oil", "1 tsp ginger and garlic paste", "4 cups water", "Salt"],
    steps: ["Soften the onions, then add the oil and berbere.", "Stir in the ginger and garlic for a minute.", "Add the lentils and water; simmer 30 minutes until thick.", "Season with salt and rest 5 minutes before serving."],
  },
  {
    id: "doro", name: "Doro Wat", amharic: "ዶሮ ወጥ", time: "2 hrs", serves: "6",
    blurb: "The holiday chicken stew, slow-cooked with eggs and spiced butter.",
    ingredients: ["1 whole chicken, cut into 12 pieces", "6 red onions, finely chopped", "4 tbsp berbere", "4 tbsp niter kibbeh", "6 hard-boiled eggs", "Juice of 1 lemon", "Salt"],
    steps: ["Soak the chicken in lemon water, then rinse.", "Cook the onions slowly for 30 minutes until deep red.", "Add the kibbeh and berbere, then the chicken; simmer 45 minutes.", "Score the eggs, add them, and simmer 15 minutes more."],
  },
  {
    id: "buna", name: "Buna: the Coffee Ceremony", amharic: "የቡና ሥነ ሥርዓት", time: "1 hr", serves: "6",
    blurb: "Roasting, grinding and brewing coffee for family and neighbours.",
    ingredients: ["1 cup green coffee beans", "Jebena (clay coffee pot)", "Water", "Sugar to serve", "Frankincense (optional)"],
    steps: ["Wash the beans and roast them in a pan until dark and fragrant.", "Grind the beans and add them to boiling water in the jebena.", "Let the grounds settle, then pour in one steady stream.", "Serve three rounds: abol, tona and baraka."],
  },
];

export function CoverSite() {
  const { tryPin } = useDisguise();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Recipe | null>(null);
  const [view, setView] = useState<"home" | "saved" | "search">("home");
  const [lastQuery, setLastQuery] = useState("");

  // The browser tab must not give Mela away either: keep the title and icon disguised while covered.
  useEffect(() => {
    const TITLE = "Enat's Kitchen — Ethiopian home recipes";
    const ICON = "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🍲</text></svg>");
    const icons = [...document.querySelectorAll<HTMLLinkElement>("link[rel~='icon']")];
    const savedIcons = icons.map((l) => l.href);
    const savedTitle = document.title;
    const apply = () => {
      if (document.title !== TITLE) document.title = TITLE;
      document.querySelectorAll<HTMLLinkElement>("link[rel~='icon']").forEach((l) => { if (l.href !== ICON) l.href = ICON; });
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["href"] });
    return () => {
      observer.disconnect();
      icons.forEach((l, i) => (l.href = savedIcons[i]));
      document.title = savedTitle === TITLE ? "Mela (መላ) — Your safety. Your voice." : savedTitle;
    };
  }, []);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    const pin = await tryPin(q);
    setQuery("");
    if (pin === "pin") return; // Mela unlocks; this cover unmounts.
    if (pin === "decoy") {
      setView("saved");
      setOpen(null);
      return;
    }
    setLastQuery(q);
    setView("search");
    setOpen(null);
  };

  const results = view === "search" ? recipes.filter((r) => `${r.name} ${r.amharic} ${r.blurb}`.toLowerCase().includes(lastQuery.toLowerCase())) : recipes;

  return (
    <div translate="no" className="fixed inset-0 z-[100] overflow-y-auto bg-[#fffaf3] font-sans text-[#3b2a1a]">
      <header className="border-b border-[#f0e2cc] bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <button onClick={() => { setView("home"); setOpen(null); }} className="text-left">
            <span className="block text-xl font-bold text-[#b4532a]">Enat&apos;s Kitchen</span>
            <span className="block text-[12px] text-[#8a6d52]">Ethiopian home recipes · የቤት ምግቦች</span>
          </button>
          <form onSubmit={search} className="flex gap-2">
            <label htmlFor="recipe-search" className="sr-only">Search recipes</label>
            <input
              id="recipe-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search recipes…"
              autoComplete="off"
              className="w-56 rounded-full border border-[#e8d5b8] bg-[#fffaf3] px-4 py-2 text-[13px] focus:border-[#b4532a] focus:outline-none"
            />
            <button className="rounded-full bg-[#b4532a] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#9a4321]">Search</button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        {open ? (
          <article className="rounded-2xl bg-white p-7 shadow-sm">
            <button onClick={() => setOpen(null)} className="text-[12px] text-[#b4532a] hover:underline">← All recipes</button>
            <h1 className="mt-3 text-3xl font-bold">{open.name} <span className="text-xl font-normal text-[#8a6d52]">{open.amharic}</span></h1>
            <p className="mt-2 text-[14px] text-[#6b5440]">{open.blurb}</p>
            <p className="mt-2 text-[12px] text-[#8a6d52]">{open.time} · Serves {open.serves}</p>
            <div className="mt-6 grid gap-8 md:grid-cols-[1fr_1.5fr]">
              <section>
                <h2 className="font-semibold">Ingredients</h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-[14px]">{open.ingredients.map((i) => <li key={i}>{i}</li>)}</ul>
              </section>
              <section>
                <h2 className="font-semibold">Method</h2>
                <ol className="mt-2 list-decimal space-y-2 pl-5 text-[14px]">{open.steps.map((s) => <li key={s}>{s}</li>)}</ol>
              </section>
            </div>
          </article>
        ) : (
          <>
            <h1 className="text-2xl font-bold">
              {view === "saved" ? "My saved recipes" : view === "search" ? `Results for “${lastQuery}”` : "Cook something comforting today"}
            </h1>
            <p className="mt-1 text-[13px] text-[#8a6d52]">
              {view === "saved" ? "4 recipes saved · Last cooked: Shiro Wat" : view === "search" && !results.length ? "No recipes found. Try “shiro” or “coffee”." : "Family recipes from kitchens across Ethiopia."}
            </p>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {(view === "search" ? results : recipes).map((r) => (
                <li key={r.id}>
                  <button onClick={() => setOpen(r)} className="w-full rounded-2xl bg-white p-5 text-left shadow-sm transition hover:shadow-md">
                    <span className="block text-lg font-semibold">{r.name} <span className="text-[14px] font-normal text-[#8a6d52]">{r.amharic}</span></span>
                    <span className="mt-1 block text-[13px] text-[#6b5440]">{r.blurb}</span>
                    <span className="mt-3 block text-[12px] text-[#8a6d52]">{r.time} · Serves {r.serves}{view === "saved" ? " · ★ Saved" : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
      <footer className="mx-auto max-w-5xl px-6 pb-10 text-[11px] text-[#a08870]">© 2026 Enat&apos;s Kitchen · Recipes shared by home cooks</footer>
    </div>
  );
}
