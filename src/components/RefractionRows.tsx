import { motion, useReducedMotion } from "framer-motion";

const pairs = [
  ["Logo", "Signal"],
  ["Product", "World"],
  ["Style", "Meaning"],
];

export function RefractionRows() {
  const reduced = useReducedMotion();
  return (
    <div className="refraction-rows">
      {pairs.map(([from, to], i) => (
        <motion.div
          key={from}
          className="refraction-row"
          initial={reduced ? false : "rest"}
          whileInView="lit"
          viewport={{ amount: 0.75, once: true }}
        >
          <span>{from}</span>
          <div className="refraction-path" aria-hidden="true">
            <motion.div
              className="refraction-in"
              variants={{ rest: { scaleX: 0 }, lit: { scaleX: 1 } }}
              transition={{ duration: .48, delay: .48 + i * .24 }}
            />
            <motion.img
              src="/images/symbol.svg"
              alt=""
              className="refraction-symbol"
              variants={{ rest: { scale: 1 }, lit: { scale: [1, 1.22, 1] } }}
              transition={{ duration: .46, delay: .94 + i * .24 }}
            />
            <motion.div
              className="refraction-out"
              variants={{ rest: { scaleX: 0 }, lit: { scaleX: 1 } }}
              transition={{ duration: .6, delay: .98 + i * .24 }}
            />
          </div>
          <span className="text-right">{to}</span>
        </motion.div>
      ))}
    </div>
  );
}
