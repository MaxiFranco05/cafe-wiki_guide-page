import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { CustomRecipeDraft } from '../../../domain/schemas';
import { buildCustomRecipe } from '../../../domain/brewing';
import { getMethodBySlug } from '../../../data/methods';
import { getRecipeById } from '../../../data/recipes';
import { CustomRecipeEditorModal, type EditorMode } from '../components/CustomRecipeEditorModal';
import { createEmptyEditorForm, editorFormFromRecipe, type EditorForm } from '../utils/recipe-display.helpers';

const v60 = getMethodBySlug('v60')!;

function renderEditor(form: EditorForm, mode: EditorMode = 'new') {
  const onSave = vi.fn((draft: CustomRecipeDraft) => {
    const built = buildCustomRecipe(draft, v60);
    if (!built.ok) throw new Error('build failed');
    return built;
  });
  render(<CustomRecipeEditorModal open method={v60} mode={mode} initialForm={form} onCancel={vi.fn()} onSave={onSave} />);
  return onSave;
}

const description = (index: number) => screen.getByLabelText(`Descripción de la fase ${index}`);

describe('Per-step description in the recipe editor (C-20 D-08)', () => {
  it('offers an optional description per phase with a counter and the automatic text as placeholder', () => {
    renderEditor({ ...createEmptyEditorForm(v60), title: 'Mi V60' });
    const field = description(2);
    expect(field.tagName).toBe('TEXTAREA');
    expect(field).toHaveAttribute('maxLength', '240');
    expect(field).toHaveAttribute('placeholder', 'Verté {agua} g hasta alcanzar {acumulado} g.');
    expect(screen.getAllByText('0/240').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Vacío: texto automático').length).toBeGreaterThan(0);

    fireEvent.change(field, { target: { value: 'Verté en espiral' } });
    expect(screen.getByText('16/240')).toBeInTheDocument();
  });

  it('inserts readable markers and previews them with the grams of the reference dose', async () => {
    const user = userEvent.setup();
    renderEditor({ ...createEmptyEditorForm(v60), title: 'Mi V60' });
    const field = description(2);
    await user.type(field, 'Verté ');
    await user.click(screen.getByRole('button', { name: 'Insertar {agua} en la descripción de la fase 2' }));
    expect(field).toHaveValue('Verté {agua}');
    const preview = document.getElementById(field.getAttribute('aria-describedby') ?? '');
    expect(preview).toHaveTextContent(/^Se verá así/);
    expect(preview?.querySelector('mark')).not.toBeNull();
  });

  it('does not offer the cumulative marker on a bloom', () => {
    renderEditor({ ...createEmptyEditorForm(v60), title: 'Mi V60' });
    expect(screen.queryByRole('button', { name: 'Insertar {acumulado} en la descripción de la fase 1' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Insertar {acumulado} en la descripción de la fase 2' })).toBeInTheDocument();
  });

  it('saves the text with engine markers, and an empty field keeps the automatic text', async () => {
    const user = userEvent.setup();
    const onSave = renderEditor({ ...createEmptyEditorForm(v60), title: 'Mi V60' });
    fireEvent.change(description(1), { target: { value: 'Verté {agua} g en espiral y esperá que baje' } });
    await user.click(screen.getByRole('button', { name: 'Guardar y usar' }));
    const draft = onSave.mock.calls[0]![0];
    expect(draft.phases[0]?.instruction).toBe('Verté {{waterGrams}} g en espiral y esperá que baje');
    expect(draft.phases[1]?.instruction).toBeUndefined();
  });

  it('brings the original text when duplicating a catalog recipe', () => {
    const kasuya = getRecipeById('v60-kasuya-4-6')!;
    renderEditor(editorFormFromRecipe(kasuya, v60, 'duplicate', 20), 'duplicate');
    const first = description(1) as HTMLTextAreaElement;
    expect(first.value.length).toBeGreaterThan(0);
    expect(first.value).not.toContain('{{');
  });
});
