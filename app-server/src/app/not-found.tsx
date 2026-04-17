import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1>Not found</h1>
      <p className="lede">
        No such page. Try <Link href="/dashboard">/dashboard</Link> or{" "}
        <Link href="/">home</Link>.
      </p>
    </>
  );
}
