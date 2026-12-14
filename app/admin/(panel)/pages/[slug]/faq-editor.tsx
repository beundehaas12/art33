"use client";

import { useActionState, useState } from "react";
import { SaveBar } from "../../actions-bar";
import { saveQuestions } from "../../../actions";

type Item = { question_nl: string; answer_nl: string; question_en: string; answer_en: string };
const empty: Item = { question_nl: "", answer_nl: "", question_en: "", answer_en: "" };

export function FaqEditor({ guideNl, guideEn, items }: { guideNl: string; guideEn: string; items: Item[] }) {
  const [rows, setRows] = useState(items);
  const [state, action, pending] = useActionState(saveQuestions, null);
  function change(index: number, patch: Partial<Item>) {
    setRows(rows.map((row, place) => place === index ? { ...row, ...patch } : row));
  }
  function move(index: number, delta: number) {
    const next = rows.slice();
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    setRows(next);
  }
  return (
    <form className="faq-form" action={action}>
      <p>Changes appear immediately. Check that the answers match your current rental pricing.</p>
      <div className="pair">
        <label>Heading, Nederlands<input name="guide_nl" defaultValue={guideNl} required /></label>
        <label>Heading, English<input name="guide_en" defaultValue={guideEn} required /></label>
      </div>
      {rows.map((row, index) => (
        <div className="faq-item" key={index}>
          <h2>Question {index + 1}</h2>
          <div className="pair">
            <label>Question, Nederlands<textarea rows={2} name="question_nl" value={row.question_nl} onChange={(event) => change(index, { question_nl: event.target.value })} required /></label>
            <label>Question, English<textarea rows={2} name="question_en" value={row.question_en} onChange={(event) => change(index, { question_en: event.target.value })} required /></label>
          </div>
          <div className="pair">
            <label>Answer, Nederlands<textarea rows={4} name="answer_nl" value={row.answer_nl} onChange={(event) => change(index, { answer_nl: event.target.value })} required /></label>
            <label>Answer, English<textarea rows={4} name="answer_en" value={row.answer_en} onChange={(event) => change(index, { answer_en: event.target.value })} required /></label>
          </div>
          <div className="actions">
            <button className="pill" type="button" disabled={index === 0} onClick={() => move(index, -1)}>Up</button>
            <button className="pill" type="button" disabled={index === rows.length - 1} onClick={() => move(index, 1)}>Down</button>
            <button className="pill" type="button" onClick={() => setRows(rows.filter((_, place) => place !== index))}>Remove</button>
          </div>
        </div>
      ))}
      <SaveBar pending={pending} error={state?.error}>
        <button className="pill" type="button" disabled={rows.length >= 40} onClick={() => setRows([...rows, empty])}>Add question</button>
      </SaveBar>
    </form>
  );
}
