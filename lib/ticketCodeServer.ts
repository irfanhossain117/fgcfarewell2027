import { randomInt } from "node:crypto";
import { TICKET_ALPHABET } from "@/lib/ticketCode";

/** Server only: makes a new short ticket number such as FGC-7K4Q-9M2X. */
export function newTicketCode(): string {
  const pick = (n: number) => Array.from({ length: n }, () => TICKET_ALPHABET[randomInt(TICKET_ALPHABET.length)]).join("");
  return `FGC-${pick(4)}-${pick(4)}`;
}
