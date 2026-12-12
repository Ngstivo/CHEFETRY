"use client";
import { useForm, useWatch } from "react-hook-form";
import { money, total } from "./pricing";
import { submit } from "./actions";
import { motion } from "motion/react";
export function Booking({
  price,
  currency,
  capacity,
  per,
  instant,
  extras,
  slots,
}: {
  price: number;
  currency: string;
  capacity: number;
  per: boolean;
  instant: boolean;
  extras: { label: string; price: number }[];
  slots: { id: string; label: string }[];
}) {
  const { register, control } = useForm({
    defaultValues: { guests: 1, selected: [] as string[] },
  });
  const n = Number(useWatch({ control, name: "guests" })),
    selected = useWatch({ control, name: "selected" });
  return (
    <motion.form
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      action={submit}
    >
      <input type="hidden" name="op" value="book" />
      <label>
        Service time · Warsaw
        <select name="target" required>
          {slots.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Guests
        <input
          type="number"
          required
          min={1}
          max={capacity}
          {...register("guests")}
        />
      </label>
      <label>
        Venue type and address within the service city
        <input required name="address" />
      </label>
      <label>
        Dietary preferences and event details
        <textarea name="diet" />
      </label>
      <label>
        Food allergies · confirm with your chef
        <textarea name="allergies" />
      </label>
      {extras.map((x, i) => (
        <label key={i}>
          <input type="checkbox" value={i + 1} {...register("selected")} />
          {x.label} + {money(x.price, currency)}
        </label>
      ))}
      <label>
        <input name="custom" type="checkbox" />
        Request a custom quote
      </label>
      <strong>
        Total ·{" "}
        {Number.isInteger(n) && n > 0 && n <= capacity
          ? money(
              total(
                price,
                per,
                n,
                extras
                  .filter((_, i) => selected?.includes(String(i + 1)))
                  .map((x) => x.price),
              ),
              currency,
            )
          : "Check guest count"}
      </strong>
      <button>{instant ? "Continue" : "Send request"}</button>
    </motion.form>
  );
}
