import { useState } from "react";
import type { FormEvent } from "react";
import { getErrorMessages } from "../../utils/getErrorMessages";
import type { RoomFormValues, Topic } from "../../types";
import TopicPicker from "../topics/TopicPicker";
import "./RoomForm.css";

interface RoomFormProps {
  topics: Topic[];
  initial?: RoomFormValues;
  submitLabel: string;
  onSubmit: (values: RoomFormValues) => Promise<void>;
}

export default function RoomForm({
  topics,
  initial,
  submitLabel,
  onSubmit,
}: RoomFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [topicNames, setTopicNames] = useState<string[]>(
    initial?.topic_names ?? [],
  );
  const [description, setDescription] = useState(initial?.description ?? "");
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors([]);
    if (topicNames.length === 0) {
      setErrors(["Add at least one topic."]);
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        topic_names: topicNames,
        description: description.trim(),
      });

    }catch (err) {
      setErrors(getErrorMessages(err));
      setSubmitting(false);
    }
  }

  return (
    <form className="card room-form" onSubmit={handleSubmit}>
      {errors.map((msg) => (
        <p key={msg} className="room-form-error">
          {msg}
        </p>
      ))}

      <label className="room-form-field">
        <span>Room name</span>
        <input
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={200}
          required
        />
      </label>

      {/* a div, not a label: clicking a label would press the first button inside it */}
      <div className="room-form-field">
        <span>Topics (1 to 5)</span>
        <TopicPicker topics={topics} value={topicNames} onChange={setTopicNames} />
      </div>

      <label className="room-form-field">
        <span>Description</span>
        <textarea
          className="input"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>

      <button type="submit" className="btn btn-primary" disabled={submitting}>
        {submitting ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}
