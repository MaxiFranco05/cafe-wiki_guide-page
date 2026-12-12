import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes, useNavigate, useSearchParams } from 'react-router';
import { useRouteScrollRestoration } from '../hooks/useRouteScrollRestoration';

const Page: React.FC<{ name: string }> = ({ name }) => {
  const navigate = useNavigate();
  const [, setParams] = useSearchParams();
  return (
    <div>
      <h1>{name}</h1>
      <Link to="/wiki/origenes/etiopia">abrir artículo</Link>
      <button type="button" onClick={() => setParams({ grupo: 'africa' })}>filtrar</button>
      <button type="button" onClick={() => navigate(-1)}>volver</button>
    </div>
  );
};

const Harness: React.FC = () => {
  useRouteScrollRestoration();
  return (
    <Routes>
      <Route path="/wiki/:section" element={<Page name="lista" />} />
      <Route path="/wiki/:section/:entry" element={<Page name="artículo" />} />
    </Routes>
  );
};

const flushFrames = () => act(async () => { await new Promise((r) => setTimeout(r, 40)); });

describe('useRouteScrollRestoration', () => {
  let scrollTo: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    Object.defineProperty(window, 'scrollY', { configurable: true, writable: true, value: 0 });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('opens a newly visited article at the top and restores the list position on back', async () => {
    render(
      <MemoryRouter initialEntries={['/wiki/origenes']}>
        <Harness />
      </MemoryRouter>,
    );
    window.scrollY = 900;
    fireEvent.scroll(window);
    await flushFrames();
    scrollTo.mockClear();

    fireEvent.click(screen.getByRole('link', { name: 'abrir artículo' }));
    expect(screen.getByRole('heading', { name: 'artículo' })).toBeInTheDocument();
    expect(scrollTo).toHaveBeenCalledWith(0, 0);

    scrollTo.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'volver' }));
    await flushFrames();
    expect(screen.getByRole('heading', { name: 'lista' })).toBeInTheDocument();
    expect(scrollTo).toHaveBeenCalledWith(0, 900);
  });

  it('keeps the scroll when only the query string changes (wiki filters)', async () => {
    render(
      <MemoryRouter initialEntries={['/wiki/origenes']}>
        <Harness />
      </MemoryRouter>,
    );
    await flushFrames();
    scrollTo.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'filtrar' }));
    await flushFrames();
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
