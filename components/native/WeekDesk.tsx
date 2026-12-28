"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Dropzone, Field, Fields, PrimaryAction, ToolFrame } from "@/components/Layout";
import { formatMinutes, placeWeek, type WeekResult } from "@/lib/week-placer";
import type { UiStrings } from "@/lib/ui-strings";

const SAMPLE = "America/New_York\nTue 09:00-12:00 free\nP1 Draft the brief 90m";

type Props = { strings: UiStrings };

export function WeekDesk({ strings }: Props) {
  const fieldId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [notes, setNotes] = useState("");
  const [week, setWeek] = useState<WeekResult | null>(null);
  const [error, setError] = useState<"empty" | "unreadable" | null>(null);
  const [working, setWorking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sampleOn, setSampleOn] = useState(false);
  const ready = notes.trim().length > 0 && !working;
  const state = working ? "working" : error ? "error" : week ? "success" : "idle";

  useEffect(() => {
    if (!working) return;
    const handle = window.setTimeout(() => {
      const placed = placeWeek(notes);
      if ("error" in placed) {
        setError(placed.error);
        setWeek(null);
      } else {
        setError(null);
        setWeek(placed);
      }
      setWorking(false);
    }, 180);
    return () => window.clearTimeout(handle);
  }, [working, notes]);

  function start() {
    if (!notes.trim()) {
      document.getElementById(fieldId)?.focus();
      return;
    }
    setCopied(false);
    setError(null);
    setWorking(true);
  }

  function loadSample() {
    setNotes(SAMPLE);
    setSampleOn(true);
    setWeek(null);
    setError(null);
    setCopied(false);
    setWorking(true);
  }

  function undoSample() {
    setNotes("");
    setSampleOn(false);
    setWeek(null);
    setError(null);
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    setNotes(text);
    setSampleOn(false);
    setWeek(null);
    setError(null);
  }

  async function copyWeek() {
    if (!week) return;
    try {
      await navigator.clipboard.writeText(week.text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function downloadWeek() {
    if (!week) return;
    const blob = new Blob([week.text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "week.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  const errorText = error === "empty" ? strings.emptyNotes : error === "unreadable" ? strings.unreadableNotes : "";

  return (
    <div data-tool="week-placer" data-capability="week-placer" data-operation="place-week" data-state={state} data-error={error ?? undefined}>
      <ToolFrame
        label={strings.toolLabel}
        state={state}
        error={error ?? undefined}
        input={
          <Fields>
            <Field label={strings.notesLabel} htmlFor={fieldId}>
              <textarea
                id={fieldId}
                data-tool-input="notes"
                rows={6}
                value={notes}
                placeholder={strings.notesPlaceholder}
                aria-invalid={error ? true : undefined}
                onChange={(event) => {
                  setNotes(event.target.value);
                  setSampleOn(false);
                  setError(null);
                }}
              />
            </Field>
            <div className="desk-file">
              <Dropzone
                file={
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".txt,text/plain"
                    aria-label={strings.chooseFile}
                    onChange={(event) => {
                      void onFile(event.target.files?.[0]);
                      event.currentTarget.value = "";
                    }}
                  />
                }
                choose={strings.chooseFile}
              />
            </div>
          </Fields>
        }
        result={week ? (
          <div className="desk-result" data-tool-output="">
            {week.note ? (
              <p className="desk-note" data-tool-status="">
                {week.note}
              </p>
            ) : null}
            {week.timezone ? <p className="desk-zone" data-tool-status="">{week.timezone}</p> : null}
            {week.days.length ? (
            <ol className="desk-strip" aria-label={strings.weekAria}>
              {week.days.map((day) => (
                <li key={day.day} className="desk-day" data-day={day.day}>
                  <h3>{day.name}</h3>
                  {day.windows.length === 0 ? <p className="desk-empty-day">{strings.noWindows}</p> : null}
                  <ul>
                    {day.blocks.map((block, index) => (
                      <li
                        key={`${day.day}-${index}`}
                        data-kind={block.kind === "task" && block.conflict ? "conflict" : block.kind}
                      >
                        <span className="desk-time">
                          {formatMinutes(block.start)}-{formatMinutes(block.end)}
                        </span>
                        {block.kind === "task" ? (
                          <span className="desk-title">
                            {block.priority ? `P${block.priority} ` : ""}
                            {block.title}
                          </span>
                        ) : (
                          <span className="desk-title">{strings.gapMark}</span>
                        )}
                        {block.kind === "task" && block.conflict ? (
                          <span className="desk-mark">{strings.conflictMark}</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
            ) : null}
            {week.unplaced.length > 0 ? (
              <div className="desk-unplaced">
                <h3>{strings.unplaced}</h3>
                <ul>
                  {week.unplaced.map((item) => (
                    <li key={item.task.id}>
                      {item.task.priority ? `P${item.task.priority} ` : ""}
                      {item.task.title}
                      {item.reason ? ` — reason: ${item.reason}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="desk-actions">
              <button type="button" className="ss-secondary" onClick={() => void copyWeek()}>
                {copied ? strings.copied : strings.copy}
              </button>
              <button type="button" className="ss-secondary" onClick={downloadWeek}>
                {strings.downloadTxt}
              </button>
              <button
                type="button"
                className="desk-quiet"
                onClick={() => {
                  setNotes("");
                  setWeek(null);
                  setError(null);
                  setSampleOn(false);
                }}
              >
                {strings.clear}
              </button>
            </div>
          </div>
        ) : undefined}
      >
        <PrimaryAction
          data-jtbd-action="plan-week"
          aria-disabled={ready ? undefined : true}
          aria-busy={working ? true : undefined}
          onClick={start}
          hint={strings.needNotes}
        >
          {working ? strings.placing : ready ? strings.planWeek : strings.needNotes}
        </PrimaryAction>
        {working ? (
          <div className="desk-progress" role="progressbar" aria-valuemin={0} aria-valuemax={1} aria-valuenow={0} aria-label={strings.progressAria}>
            <span data-tool-status="">{strings.placing}</span>
          </div>
        ) : null}
        {error ? (
          <p className="desk-error" role="alert" data-tool-status="">
            {errorText}
          </p>
        ) : null}
        <div className="desk-sample" data-shipsite-sample="">
          {sampleOn ? (
            <button type="button" className="ss-secondary" onClick={undoSample}>
              {strings.sampleUndo}
            </button>
          ) : (
            <button type="button" className="ss-secondary" data-shipsite-example="" onClick={loadSample}>
              {strings.trySample}
            </button>
          )}
          <p className="desk-sample-credit" data-shipsite-example-credit="">
            Sample notes in the style of “The Gift of the Magi” by O. Henry (public domain; Project Gutenberg eBook #7256).
          </p>
        </div>
      </ToolFrame>
    </div>
  );
}
