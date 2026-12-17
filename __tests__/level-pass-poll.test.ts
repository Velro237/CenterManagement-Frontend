import { waitForPass } from '@/api/student';
import { callFunction } from '@/lib/functions';

jest.mock('@/lib/functions', () => ({ callFunction: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const mocked = callFunction as jest.MockedFunction<typeof callFunction>;

describe('waitForPass', () => {
  beforeEach(() => mocked.mockReset());

  it('polls until the provider confirms the payment', async () => {
    mocked
      .mockResolvedValueOnce({ status: 'pending', amount: 2500, app_pass: null })
      .mockResolvedValueOnce({ status: 'pending', amount: 2500, app_pass: null })
      .mockResolvedValueOnce({ status: 'paid', amount: 2500, app_pass: { id: 'a', status: 'active', expires_at: '2027-01-29', level_id: 'l' } });
    const sleep = jest.fn().mockResolvedValue(undefined);
    const r = await waitForPass('pay-1', { sleep, intervalMs: 10 });
    expect(r.status).toBe('paid');
    expect(mocked).toHaveBeenCalledTimes(3);
    expect(mocked).toHaveBeenCalledWith('level-pass', { action: 'status', payment_id: 'pay-1' });
    expect(sleep).toHaveBeenCalledTimes(2);
  });

  it('gives up after the timeout and returns the pending state', async () => {
    mocked.mockResolvedValue({ status: 'pending', amount: 2500, app_pass: null });
    const r = await waitForPass('pay-2', { sleep: () => Promise.resolve(), intervalMs: 10, timeoutMs: 30 });
    expect(r.status).toBe('pending');
    expect(mocked).toHaveBeenCalledTimes(4);
  });
});
