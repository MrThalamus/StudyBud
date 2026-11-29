import { useState } from "react";
import type { KeyboardEvent } from "react";
import type { Topic } from "../../types";
import "./TopicPicker.css";

interface TopicPickerProps {
  topics: Topic[]; // every existing topic: the source of the suggestions
  value: string[]; // the names chosen so far
  onChange: (names: string[]) => void;
  max?: number;
}

const MAX_SUGGESTIONS = 6;

// A search box for picking topics. Typing shows the matching topics to click;
// if nothing matches, Enter adds what you typed as a new topic.
export default function TopicPicker({
  topics,
  value,
  onChange,
  max = 5,
}: TopicPickerProps) {
  const [text, setText] = useState("");

  const typed = text.trim();
  const lower = typed.toLowerCase();
  const full = value.length >= max;

  // "python" and "Python" are the same topic
  const isChosen = (name: string) =>
    value.some((chosen) => chosen.toLowerCase() === name.toLowerCase());

  // Existing topics that contain the typed text and are not chosen yet
  const suggestions =
    typed === ""
      ? []
      : topics
          .filter(
            (topic) =>
              topic.name.toLowerCase().includes(lower) && !isChosen(topic.name),
          )
          .slice(0, MAX_SUGGESTIONS);

  const exact = topics.find((topic) => topic.name.toLowerCase() === lower);
  const canAddNew = typed !== "" && !exact && !isChosen(typed);

  function add(name: string) {
    if (!isChosen(name) && !full) onChange([...value, name]);
    setText("");
  }

  // Enter / leaving the box: use the existing spelling if the topic exists
  function addTyped() {
    if (typed === "") return;
    add(exact ? exact.name : typed);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault(); // Enter must not submit the whole room form
      addTyped();
    }
  }

  return (
    <div className="topic-picker">
      {value.length > 0 && (
        <div className="topic-picker-chips">
          {value.map((name) => (
            <span key={name} className="tag topic-picker-chip">
              {name}
              <button
                type="button"
                aria-label={`Remove ${name}`}
                onClick={() => onChange(value.filter((item) => item !== name))}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {full ? (
        <p className="topic-picker-hint">
          Maximum of {max} topics. Remove one to add another.
        </p>
      ) : (
        <>
          <input
            className="input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={addTyped}
            placeholder="Search a topic or type a new one"
            maxLength={200}
          />

          {(suggestions.length > 0 || canAddNew) && (
            <ul className="topic-picker-list">
              {suggestions.map((topic) => (
                <li key={topic.id}>
                  {/* mouseDown + preventDefault: clicking must not blur the input first */}
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => add(topic.name)}
                  >
                    {topic.name}
                  </button>
                </li>
              ))}
              {canAddNew && (
                <li>
                  <button
                    type="button"
                    className="topic-picker-new"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => add(typed)}
                  >
                    + Add "{typed}" as a new topic
                  </button>
                </li>
              )}
            </ul>
          )}

          <p className="topic-picker-hint">
            Press Enter to add · {value.length} of {max} topics
          </p>
        </>
      )}
    </div>
  );
}
