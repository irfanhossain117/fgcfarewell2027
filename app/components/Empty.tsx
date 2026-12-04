export default function Empty({ title, text, card = true }: { title: string; text: string; card?: boolean }) {
  return (
    <div className={(card ? "card " : "") + "empty"}>
      <b>{title}</b>
      {text}
    </div>
  );
}
