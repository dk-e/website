import type { Metadata } from "next";
import BackLink from "../../components/back-link";
import Kova from "./kova";
import Nandglass from "./nandglass";

export const metadata: Metadata = {
  title: "Experiments",
  description:
    "A computer made of NAND gates and a programming language that compiles itself.",
};

const prose = "max-w-[62ch] leading-[1.65] text-pretty text-zinc-300";

export default function ExperimentsPage() {
  return (
    <div className="space-y-16">
      <header className="space-y-4">
        <BackLink href="/" />
        <h1 className="page-title">Experiments</h1>
        <p className={prose}>
          Things I’m trying out to see how they work. I’ll write a post about
          each one when I’m done.
        </p>
      </header>

      <section
        id="nandglass"
        aria-labelledby="nandglass-title"
        className="scroll-mt-8 space-y-5"
      >
        <div className="space-y-2">
          <h2 id="nandglass-title" className="font-semibold text-zinc-50">
            Nandglass
          </h2>
          <p className={prose}>
            A 16-bit computer whose processor is 1,528 NAND gates. It’s running
            below, along with its own little operating system and a game. Move
            the ship, then follow that move down to a single gate.
          </p>
        </div>
        <Nandglass />
      </section>

      <section
        id="kova"
        aria-labelledby="kova-title"
        className="scroll-mt-8 space-y-5"
      >
        <div className="space-y-2">
          <h2 id="kova-title" className="font-semibold text-zinc-50">
            Kova
          </h2>
          <p className={prose}>
            A programming language that turns into C, then into a native
            program.
          </p>
        </div>
        <Kova />
      </section>
    </div>
  );
}
