import Link from "next/link";
import { Undo2 } from "lucide-react";

export default function BackLink({ href }: { href: string }) {
  return (
    <Link href={href} className="more-link group">
      <Undo2
        aria-hidden="true"
        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-1"
      />
      <span>Back</span>
    </Link>
  );
}
