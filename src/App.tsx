import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { usePage } from "@/lib/usePage";
import { useEffect } from "react";
import { Grain, DotScreen } from "@/components/Texture";
import { ThemeToggle } from "@/components/ThemeToggle";
import Index from "@/pages/Index";
import Photography from "@/pages/Photography";
import GraphicDesign from "@/pages/GraphicDesign";
import Swiss from "@/pages/Swiss";
import Tree from "@/pages/Tree";
import TreeBare from "@/pages/TreeBare";
import Archive from "@/pages/Archive";
import Colophon from "@/pages/Colophon";
import Google from "@/pages/Google";
import Aube from "@/pages/Aube";
import Betteride from "@/pages/Betteride";
import Nothing from "@/pages/Nothing";
import Berlin from "@/pages/Berlin";
import NotFound from "@/pages/NotFound";

function NimesRedirect() {
  useEffect(() => {
    window.location.replace("/nimes/index.html");
  }, []);
  return null;
}

function ScrollTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      const previous = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = "auto";
      window.scrollTo(0, 0);
      document.documentElement.style.scrollBehavior = previous;
      return;
    }

    // A fresh visit begins with the opener; zone back links target the index.
    // Two frames give route effects time to install before the jump.
    let second = 0;
    const first = window.requestAnimationFrame(() => {
      second = window.requestAnimationFrame(() => {
        const previous = document.documentElement.style.scrollBehavior;
        document.documentElement.style.scrollBehavior = "auto";
        document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
        document.documentElement.style.scrollBehavior = previous;
      });
    });
    return () => {
      window.cancelAnimationFrame(first);
      window.cancelAnimationFrame(second);
    };
  }, [pathname, hash]);
  return null;
}

/**
 * Texture belongs to the archive, not to the zones. A zone is allowed to
 * disagree, and a light Google page with film grain over it would be neither
 * one thing nor the other.
 */
const ZONES = ["/google", "/aube", "/betteride", "/nothing", "/berlin", "/swiss", "/tree/bare"];

/**
 * Pages that are already a dense field of type. The tree is meant to be the
 * paper the archive is printed on, but behind a list you are supposed to scan
 * it stops reading as background and starts reading as a second picture laid
 * over the first. These pages go without it, and their grain steps down too.
 */
const QUIET = ["/photography", "/graphic-design", "/archive"];

function Theme() {
  const pathname = usePage();
  if (ZONES.includes(pathname)) return null;
  return <ThemeToggle />;
}

function Texture() {
  const pathname = usePage();
  const quiet = QUIET.includes(pathname);

  useEffect(() => {
    const root = document.documentElement;
    if (quiet) root.setAttribute("data-quiet", "");
    else root.removeAttribute("data-quiet");
    return () => root.removeAttribute("data-quiet");
  }, [quiet]);

  if (ZONES.includes(pathname)) return null;
  return (
    <>
      <DotScreen />
      <Grain />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollTop />
      <Texture />
      <Theme />
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/photography" element={<Photography />} />
        <Route path="/graphic-design" element={<GraphicDesign />} />
        <Route path="/swiss" element={<Swiss />} />
        <Route path="/tree" element={<Tree />} />
        <Route path="/tree/bare" element={<TreeBare />} />
        <Route path="/archive" element={<Archive />} />
        <Route path="/index.txt" element={<Colophon />} />
        <Route path="/google" element={<Google />} />
        <Route path="/aube" element={<Aube />} />
        <Route path="/betteride" element={<Betteride />} />
        <Route path="/nothing" element={<Nothing />} />
        <Route path="/berlin" element={<Berlin />} />
        <Route path="/nimes" element={<NimesRedirect />} />
        <Route path="/nimes/" element={<NimesRedirect />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
