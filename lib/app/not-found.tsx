import Link from "next/link";

export default function NotFound() {
  return (
    <div className="login-wrap">
      <div className="card empty" style={{ maxWidth: 420 }}>
        <b>Page not found</b>
        <p style={{ marginBottom: 14 }}>The page you are looking for does not exist.</p>
        <Link className="btn btn-primary" href="/">Back to home</Link>
      </div>
    </div>
  );
}
