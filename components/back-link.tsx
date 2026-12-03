import { Link } from "next-view-transitions";
import { Undo2 } from "lucide-react";

export default function BackLink({ href }: { href: string }) {
  return (
    <Link href={href} className="nav-back group">
      <Undo2 className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1" />
      <span>Back</span>
    </Link>
  );
}
