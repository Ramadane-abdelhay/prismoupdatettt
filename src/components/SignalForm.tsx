import { useRef, useState, type FormEvent } from "react";
import { Mail, MessageCircle } from "lucide-react";
import { GlassStar } from "./GlassStar";

const EMAIL = "hello@prismolab.studio";
const WHATSAPP = "212616751971";

const kinds = [
  { label: "Brand identity", phrase: "a brand identity" },
  { label: "Art direction", phrase: "art direction" },
  { label: "Social content", phrase: "social content" },
  { label: "Website", phrase: "a website" },
  { label: "Packaging", phrase: "packaging" },
  { label: "Something new", phrase: "something new" },
];
const moods = ["Bold", "Calm", "Playful", "Elegant", "Raw", "Dreamy", "Futuristic", "Warm"];

type Channel = "whatsapp" | "email";

function list(words: string[]) {
  const lower = words.map((word) => word.toLowerCase());
  return lower.length < 2
    ? lower.join("")
    : `${lower.slice(0, -1).join(", ")} and ${lower[lower.length - 1]}`;
}

/** One sentence to complete. It opens WhatsApp or email with the message written. */
export function SignalForm() {
  const [name, setName] = useState("");
  const [kind, setKind] = useState("");
  const [mood, setMood] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [beam, setBeam] = useState(false);
  const [ready, setReady] = useState<{ channel: Channel; text: string; url: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const busy = useRef(false);

  const phrase = kinds.find(({ label }) => label === kind)?.phrase ?? "";
  const answers = [name.trim(), kind, mood.length, note.trim()].map(Boolean);

  function compose(channel: Channel) {
    const sentence = [
      `Hi Prismo, I'm ${name.trim()}.`,
      `I want to create ${phrase}.`,
      mood.length ? `It should feel ${list(mood)}.` : "",
    ];
    const text = [sentence.filter(Boolean).join(" "), note.trim()].filter(Boolean).join("\n\n");
    const url =
      channel === "whatsapp"
        ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`
        : `mailto:${EMAIL}?subject=${encodeURIComponent(`New project from ${name.trim()}: ${kind}`)}&body=${encodeURIComponent(text.replace(/\n/g, "\r\n"))}`;
    return { channel, text, url };
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const message = compose(button?.value === "email" ? "email" : "whatsapp");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    busy.current = true;
    setBeam(true);
    setCopied(false);
    // Short enough that browsers still count the new tab as part of the click.
    window.setTimeout(
      () => {
        if (message.channel === "email") {
          window.location.href = message.url;
        } else {
          const tab = window.open(message.url, "_blank");
          if (tab) tab.opener = null;
          else window.location.href = message.url;
        }
        setReady(message);
      },
      still ? 0 : 650,
    );
    window.setTimeout(() => {
      setBeam(false);
      busy.current = false;
    }, 1500);
  }

  async function copy() {
    if (!ready) return;
    try {
      await navigator.clipboard.writeText(ready.text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <form className="s-form" data-beam={beam || undefined} onSubmit={send}>
      <div className="s-signal" aria-hidden="true">
        <div className="s-beam" />
        <GlassStar colors={answers} burst={beam} />
      </div>

      <div className="s-lines">
        <label className="s-line">
          Hi Prismo, I’m{" "}
          <input
            name="name"
            autoComplete="name"
            required
            maxLength={60}
            placeholder="your name"
            value={name}
            style={{ backgroundSize: `${Math.max(4, name.length * 0.56)}em 100%` }}
            onChange={(event) => setName(event.target.value)}
          />
        </label>

        <fieldset>
          <legend className="s-line">
            I want to create <b data-empty={!phrase || undefined}>{phrase || "what?"}</b>
          </legend>
          <div className="s-chips">
            {kinds.map(({ label }) => (
              <label key={label}>
                <input
                  type="radio"
                  name="kind"
                  required
                  value={label}
                  checked={kind === label}
                  onChange={() => setKind(label)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="s-line">
            It should feel{" "}
            <b data-empty={!mood.length || undefined}>{list(mood) || "how? (up to 3)"}</b>
          </legend>
          <div className="s-chips">
            {moods.map((label) => {
              const on = mood.includes(label);
              return (
                <label key={label}>
                  <input
                    type="checkbox"
                    name="mood"
                    value={label}
                    checked={on}
                    disabled={!on && mood.length === 3}
                    onChange={() =>
                      setMood(on ? mood.filter((word) => word !== label) : [...mood, label])
                    }
                  />
                  <span>{label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <label className="s-note">
          Anything else? (optional)
          <textarea
            name="note"
            rows={3}
            maxLength={1200}
            placeholder="Your idea, your deadline, a link you love…"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </label>

        <div className="s-send">
          <button type="submit" value="whatsapp" className="s-main">
            <MessageCircle size={18} aria-hidden="true" /> Send on WhatsApp
          </button>
          <button type="submit" value="email">
            <Mail size={18} aria-hidden="true" /> Send by email
          </button>
        </div>

        <div className="s-status" role="status">
          {ready ? (
            <>
              <p>
                <strong>One last step.</strong> Your message is written in{" "}
                {ready.channel === "whatsapp" ? "WhatsApp" : "your email app"}. Press send there and
                it reaches Prismo.
              </p>
              <p>
                Nothing opened?{" "}
                <a
                  href={ready.url}
                  target={ready.channel === "whatsapp" ? "_blank" : undefined}
                  rel="noreferrer"
                >
                  Open it again
                </a>{" "}
                or{" "}
                <button type="button" onClick={copy}>
                  {copied ? "copied" : "copy the message"}
                </button>{" "}
                and send it to{" "}
                {ready.channel === "whatsapp" ? (
                  <span className="whitespace-nowrap">+212 616-751971</span>
                ) : (
                  EMAIL
                )}
                .
              </p>
            </>
          ) : (
            <p>Your message opens ready to send. You can read it before it goes.</p>
          )}
        </div>
      </div>
    </form>
  );
}
