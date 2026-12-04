export default function SectionHead({ p }: { p: { label: string; title: string; desc: string } }) {
  return (
    <div className="sec-head">
      <p className="label">{p.label}</p>
      <h2>{p.title}</h2>
      {p.desc && <p>{p.desc}</p>}
    </div>
  );
}
