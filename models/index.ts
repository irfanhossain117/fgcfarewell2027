import { Schema, model, models, type Model } from "mongoose";
import type { CollectionKey } from "@/lib/collections";

const opts = { timestamps: true } as const;
const str = (max: number, required = false) => ({ type: String, trim: true, maxlength: max, required, default: "" });

const Registration =
  models.Registration ||
  model(
    "Registration",
    new Schema(
      {
        name: str(120, true), roll: str(30, true), phone: str(20, true), dept: str(60, true),
        section: str(20), shirt: str(20), food: str(40), payMethod: str(40, true),
        sender: str(20), trx: str(40), note: str(500),
        status: { type: String, enum: ["Pending", "Confirmed", "Rejected"], default: "Pending", index: true },
      },
      opts,
    ).index({ roll: 1, dept: 1 }).index({ trx: 1 }),
  );

const Performance =
  models.Performance ||
  model(
    "Performance",
    new Schema(
      {
        name: str(120, true), roll: str(30, true), dept: str(60, true), type: str(60, true),
        title: str(200, true), members: str(1000),
        status: { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Pending", index: true },
      },
      opts,
    ),
  );

const Schedule = models.Schedule || model("Schedule", new Schema({ time: str(40, true), title: str(200, true), desc: str(500), order: { type: Number, default: 0 } }, opts));
const Guest = models.Guest || model("Guest", new Schema({ name: str(120, true), role: str(120, true), note: str(300), order: { type: Number, default: 0 } }, opts));
const Notice = models.Notice || model("Notice", new Schema({ text: str(1000, true), date: str(40) }, opts));
const Photo = models.Photo || model("Photo", new Schema({ url: str(1000, true), caption: str(200), order: { type: Number, default: 0 } }, opts));
const Setting = models.Setting || model("Setting", new Schema({ key: { type: String, unique: true }, data: Schema.Types.Mixed }, opts));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const MODELS: Record<CollectionKey, Model<any>> = {
  registrations: Registration, performances: Performance, schedule: Schedule, guests: Guest, notices: Notice, photos: Photo,
};
export { Registration, Performance, Schedule, Guest, Notice, Photo, Setting };
