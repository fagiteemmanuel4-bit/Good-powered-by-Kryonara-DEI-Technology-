import Link from "next/link"

interface GooBrandProps {
  className?: string
}

export default function GooBrand({
  className = "text-3xl font-black tracking-tight text-zinc-950",
}: GooBrandProps) {
  return (
    <Link href="/" aria-label="Goo home" className={className}>
      goo<span className="text-orange-600">.</span>
    </Link>
  )
}
