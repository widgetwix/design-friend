import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

const reduceMotion = () => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: true });
};

describe('Design Friend', () => {
  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '';
    window.scrollTo = vi.fn();
    reduceMotion();
  });

  it('starts without asking for an account', async () => {
    render(<App />);
    expect(screen.queryByLabelText(/email|password/i)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: /get started/i }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('01of 20 rooms');
  });

  it('hides style names while swiping', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: /get started/i }));
    expect(document.body.textContent).not.toMatch(/japan|classical|modern|eclectic|minimal/i);
  });

  it('works by keyboard from start to result', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: /get started/i }));
    for (let i = 0; i < 20; i++) fireEvent.keyDown(window, { key: i % 3 ? 'ArrowLeft' : 'ArrowRight' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Now show us what you saw');
    await userEvent.click(screen.getByRole('button', { name: /skip to my result/i }));
    expect(screen.getByText(/read from 20 rooms: 7 kept, 13 passed/i)).toBeInTheDocument();
    expect(screen.getByText(/not on your room/i)).toBeInTheDocument();
  });

  it('goes from circling to a read built on what was circled', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: /get started/i }));
    for (let i = 0; i < 20; i++) fireEvent.keyDown(window, { key: i % 3 ? 'ArrowLeft' : 'ArrowRight' });
    await userEvent.click(screen.getByRole('button', { name: /pick up the pencil/i }));
    expect(screen.getByText('Room 1 of 7')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('You kept this room');

    // By list, as someone on a keyboard would.
    await userEvent.click(screen.getByRole('button', { name: /pick from a list/i }));
    const choice = document.querySelector('.choices button');
    const name = choice.textContent;
    await userEvent.click(choice);

    // Neither answer is chosen for them, and moving on asks for one.
    const love = screen.getByRole('button', { name: 'Love it' });
    const leave = screen.getByRole('button', { name: 'Leave it out' });
    expect(love).toHaveAttribute('aria-pressed', 'false');
    expect(leave).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(screen.getByRole('button', { name: /next room/i }));
    expect(screen.getByText('Room 1 of 7')).toBeInTheDocument();
    await userEvent.click(leave);
    await userEvent.click(love);
    expect(leave).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(screen.getByRole('button', { name: 'Mood' }));
    await userEvent.type(screen.getByLabelText(/say more/i), 'so cosy');

    // By tapping the picture, then putting a name to it themselves.
    const pad = document.querySelector('.pad');
    fireEvent.pointerDown(pad, { pointerId: 1, clientX: 150, clientY: 360 });
    fireEvent.pointerUp(pad, { pointerId: 1, clientX: 150, clientY: 360 });
    await userEvent.click(screen.getByRole('button', { name: /not this/i }));
    await userEvent.type(screen.getByLabelText(/your own words/i), 'mystery thing{Enter}');
    await userEvent.click(screen.getByRole('button', { name: 'Leave it out' }));

    await userEvent.click(screen.getByRole('button', { name: /that's enough/i }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Your clippings');
    expect(screen.getByRole('heading', { name })).toBeInTheDocument();
    expect(screen.getByText('"so cosy"')).toBeInTheDocument();

    // Tapping a clipping opens that one, not the last one circled.
    await userEvent.click(screen.getByRole('button', { name: `Change ${name}` }));
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(name);
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByRole('heading', { name: 'mystery thing' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /write my read/i }));
    expect(document.querySelectorAll('.para')).toHaveLength(5);
    expect(document.querySelector('.paragraphs')).toHaveTextContent('so cosy');
    expect(screen.getByRole('button', { name: /download as pdf/i })).toBeEnabled();
    expect(screen.queryByRole('button', { name: /copy my read/i })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: /edit my clippings/i }));
    await userEvent.click(screen.getByRole('button', { name: `Remove ${name}` }));
    expect(screen.queryByText('"so cosy"')).toBeNull();
  });

  it('lets people look back through every room they saw', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: /get started/i }));
    const answers = ['ArrowRight', 'ArrowLeft', 'ArrowDown', ...Array.from({ length: 18 }, (_, i) => (i % 3 ? 'ArrowLeft' : 'ArrowRight'))];
    for (const key of answers) fireEvent.keyDown(window, { key });
    await userEvent.click(screen.getByRole('button', { name: /skip to my result/i }));
    expect(screen.getByText(/7 kept, 13 passed, 1 not sure/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /go through all 21 rooms/i }));
    const said = () => document.querySelector('.carousel [role=status]').textContent;
    expect(said()).toMatch(/^Room 1 of 21, .+\. Kept\.$/);
    const dialog = document.querySelector('.carousel');
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    expect(said()).toMatch(/^Room 2 of 21, .+\. Passed\.$/);
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    expect(said()).toMatch(/Not sure\.$/);
    fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
    expect(said()).toMatch(/^Room 2 of 21/);
  });

  it('asks for more when everything was kept', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: /get started/i }));
    for (let i = 0; i < 20; i++) fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('You kept nearly everything');
    await userEvent.click(screen.getByRole('button', { name: /keep swiping/i }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('21of 26 rooms');
  });

  it('says so when "Not sure" swaps the photo', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: /get started/i }));
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(screen.getByText("Set aside. Here's another for room 1.")).toBeInTheDocument();
  });

  it('offers a first impression after ten rooms, and a way back', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: /get started/i }));
    expect(screen.queryByRole('button', { name: /first impression/i })).toBeNull();
    for (let i = 0; i < 10; i++) fireEvent.keyDown(window, { key: i % 2 ? 'ArrowLeft' : 'ArrowRight' });
    await userEvent.click(screen.getByRole('button', { name: /first impression/i }));
    expect(screen.getByText(/a first impression ·/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /keep swiping to 20/i }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('11of 20 rooms');
  });

  it('continues where the person left off', async () => {
    const first = render(<App />);
    await userEvent.click(screen.getByRole('button', { name: /get started/i }));
    act(() => { fireEvent.keyDown(window, { key: 'ArrowRight' }); });
    first.unmount();
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: /continue at room 2/i }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('02of 20 rooms');
  });
});
