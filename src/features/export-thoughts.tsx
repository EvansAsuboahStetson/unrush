import { useEffect, useRef, useState } from 'react';
import { thoughtDocument, type ExportSource } from '../application/export-thoughts';
import { getContent } from '../content/registry';
import { Button, Copy, InlineError, MomentPanel } from '../ui/primitives';

export function ExportThoughts({
  repository,
  id,
  saveFile,
  disabled = false,
}: {
  repository: ExportSource;
  id?: string;
  saveFile: (json: string) => Promise<boolean>;
  disabled?: boolean;
}) {
  const copy = getContent().thoughtExport;
  const [state, set] = useState<'idle' | 'confirm' | 'busy' | 'empty' | 'done' | 'error'>('idle');
  const request = useRef(0);
  const pending = useRef(false);
  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );
  async function choose() {
    if (pending.current || disabled) return;
    pending.current = true;
    const ticket = ++request.current;
    set('busy');
    try {
      const json = await thoughtDocument(repository, id);
      if (request.current !== ticket) return;
      if (!json) {
        set('empty');
        return;
      }
      const saved = await saveFile(json);
      if (request.current === ticket) set(saved ? 'done' : 'idle');
    } catch {
      if (request.current === ticket) set('error');
    } finally {
      pending.current = false;
    }
  }
  if (state === 'confirm')
    return (
      <MomentPanel>
        <Copy>{id === undefined ? copy.scope : copy.savedOnly}</Copy>
        <Copy>{copy.warning}</Copy>
        <Button label={copy.choose} disabled={disabled} onPress={() => void choose()} />
        <Button label={copy.cancel} onPress={() => set('idle')} />
      </MomentPanel>
    );
  return (
    <>
      <Button
        label={id === undefined ? copy.all : copy.one}
        disabled={disabled || state === 'busy'}
        onPress={() => set('confirm')}
      />
      {state === 'error' && <InlineError message={copy.error} />}
      {(state === 'done' || state === 'empty') && <Copy>{copy[state]}</Copy>}
    </>
  );
}
