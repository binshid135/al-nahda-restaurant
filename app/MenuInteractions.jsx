"use client";
import { useEffect } from "react";
export default function MenuInteractions({ menu }) {
  useEffect(() => {
    if (window.__alNahdaMenuLoaded) return;
    window.__alNahdaMenuLoaded = true;
    window.NAHDA = menu;
    window.MENU = menu.items.map((i) => [
      i.id,
      i.key,
      i.name,
      i.ar || i.name,
      i.ml || i.name,
      +i.popular,
    ]);
    window.MENU_CATEGORIES = [
      ["popular", "Popular", "الأطباق المفضلة", "പ്രിയപ്പെട്ട വിഭവങ്ങൾ"],
      ...menu.groups.map((g) => [g.id, g.name, g.ar || g.name, g.ml || g.name]),
    ];
    window.PRINTED_PRICES = Object.fromEntries(
      menu.items.filter((i) => i.price).map((i) => [i.id, [i.price, i.note]]),
    );
    window.PRINTED_ASP = menu.items.filter((i) => i.asp).map((i) => i.id);
    window.MENU_GROUPS = Object.fromEntries(
      menu.groups.map((g) => [g.id, { ...g, description: g.desc }]),
    );
    const script = document.createElement("script");
    script.src = "/app-photos-20261230-v5.js?v=studio";
    script.onerror = () => {
      delete window.__alNahdaMenuLoaded;
    };
    document.body.appendChild(script);
  }, [menu]);
  return null;
}
