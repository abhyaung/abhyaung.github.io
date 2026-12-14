import { act, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import App from './App';

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  window.scrollTo = jest.fn();
});

test('the Toolbox card links to its case study', () => {
  render(<App />);
  const card = screen.getByRole('heading', { name: 'Toolbox FAQ and Foreman' }).closest('article');
  expect(within(card).getByRole('link', { name: 'Case Study' })).toHaveAttribute(
    'href', '#/projects/toolbox-faq',
  );
});

test('a shared Toolbox link opens the evidence and offers a way back', () => {
  window.history.replaceState(null, '', '/#/projects/toolbox-faq');
  render(<App />);
  expect(screen.getByRole('heading', { level: 1, name: 'Toolbox FAQ and Foreman' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'How I tested it' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'All projects' })).toHaveAttribute('href', '#work');
});

test('an unknown study URL provides a return link', () => {
  window.history.replaceState(null, '', '/#/projects/does-not-exist');
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Case study not found' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'All projects' })).toHaveAttribute('href', '#work');
});

test('all portfolio and GitHub study links open complete pages and return to work', () => {
  render(<App />);
  const work = screen.getByRole('heading', { name: 'Selected work' }).closest('section');
  const routes = [...new Set(
    Array.from(work.querySelectorAll('a[href^="#/projects/"]'), (link) => link.hash),
  )];
  expect(routes).toHaveLength(22);
  for (const route of routes) {
    act(() => {
      window.history.replaceState(null, '', `/${route}`);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.queryByRole('heading', { name: 'Case study not found' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'The problem' }).nextElementSibling.textContent).not.toBe('');
    expect(screen.getByRole('heading', { name: /^(Why this approach|How I decided)$/ }).nextElementSibling.textContent).not.toBe('');
    expect(screen.getByRole('heading', { name: 'How I tested it' }).nextElementSibling.textContent).not.toBe('');
  }
  act(() => {
    window.history.replaceState(null, '', '/#work');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
  expect(screen.getByRole('heading', { name: 'Selected work' })).toBeInTheDocument();
});
