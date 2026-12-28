import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { GlobalSearch } from '@/components/layout/GlobalSearch';

class TestResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GlobalSearch', () => {
  it('keeps the command list mounted while entering the minimum search length', () => {
    vi.stubGlobal('ResizeObserver', TestResizeObserver);

    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <GlobalSearch />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const input = screen.getByPlaceholderText('Search by customer, phone, order, bill, or furniture…');

    fireEvent.change(input, { target: { value: 'x' } });

    expect((input as HTMLInputElement).value).toBe('x');
    expect(screen.getByText('Type at least 2 characters to search your records.')).toBeTruthy();
  });
});