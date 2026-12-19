import { useEffect, useState } from 'react';
import { settingsApi } from '../../api';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';

const TIMEZONES = [
  'Asia/Karachi', 'UTC', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Dhaka',
  'Asia/Singapore', 'Europe/London', 'Europe/Paris',
  'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'Australia/Sydney',
];

const CURRENCIES = [
  { code: 'PKR', symbol: 'Rs ' }, { code: 'USD', symbol: '$' }, { code: 'EUR', symbol: '€' },
  { code: 'GBP', symbol: '£' }, { code: 'AED', symbol: 'د.إ' }, { code: 'INR', symbol: '₹' },
  { code: 'BDT', symbol: '৳' }, { code: 'SAR', symbol: '﷼' },
];

export default function Settings() {
  const { settings, refresh } = useSettings();
  const { toast } = useToast();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => setForm(settings), [settings]);

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const setCurrency = (code) => {
    const cur = CURRENCIES.find((c) => c.code === code);
    setForm((f) => ({ ...f, currency_code: code, currency_symbol: cur?.symbol || f.currency_symbol }));
  };

  const save = async () => {
    setSaving(true);
    try {
      await settingsApi.update(form);
      await refresh();
      toast('Settings saved');
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
      <Card title="Restaurant Details">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Restaurant name" value={form.restaurant_name || ''} onChange={(e) => set('restaurant_name', e.target.value)} />
          <Input label="Phone" value={form.restaurant_phone || ''} onChange={(e) => set('restaurant_phone', e.target.value)} />
          <div className="sm:col-span-2">
            <Input label="Address" value={form.restaurant_address || ''} onChange={(e) => set('restaurant_address', e.target.value)} />
          </div>
        </div>
      </Card>

      <Card title="Service Charge & Tax">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Service charge name"
              value={form.service_charge_name || ''}
              onChange={(e) => set('service_charge_name', e.target.value)}
              placeholder="Service Charge"
            />
            <Input
              label="Service charge (%)"
              type="number"
              min="0"
              step="0.01"
              value={form.service_charge_rate ?? ''}
              onChange={(e) => set('service_charge_rate', e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Tax name" value={form.tax_name || ''} onChange={(e) => set('tax_name', e.target.value)} placeholder="VAT / GST / Sales Tax" />
            <Input label="Tax rate (%)" type="number" min="0" step="0.01" value={form.tax_rate || ''} onChange={(e) => set('tax_rate', e.target.value)} />
          </div>
          <Select
            label="Charge the service charge on"
            value={String(form.service_charge_dine_in_only ?? '1')}
            onChange={(e) => set('service_charge_dine_in_only', e.target.value)}
          >
            <option value="1">Dine-in orders only</option>
            <option value="0">Every order — dine-in, takeaway and delivery</option>
          </Select>
          <p className="text-xs text-slate-500">
            The service charge is added to the discounted subtotal, and tax is
            then charged on both. Tax applies to every order regardless of this
            setting. Set either rate to 0 to leave it off the bill.
          </p>
        </div>
      </Card>

      <Card title="Currency & Timezone">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Select label="Currency" value={form.currency_code || 'USD'} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>{c.code} ({c.symbol})</option>
            ))}
          </Select>
          <Input label="Currency symbol" value={form.currency_symbol || ''} onChange={(e) => set('currency_symbol', e.target.value)} />
          <Select label="Timezone" value={form.timezone || 'UTC'} onChange={(e) => set('timezone', e.target.value)}>
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </Select>
          <Select
            label="Show decimals on prices"
            value={form.currency_decimals ?? '0'}
            onChange={(e) => set('currency_decimals', e.target.value)}
          >
            <option value="0">No — whole numbers (Rs 1,250)</option>
            <option value="2">Yes — two decimals (Rs 1,250.00)</option>
          </Select>
        </div>
      </Card>

      <Card title="Receipt & Printer">
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Receipt printer name" value={form.receipt_printer || ''} onChange={(e) => set('receipt_printer', e.target.value)} placeholder="e.g. EPSON TM-T20III" />
            <Select
              label="Paper width"
              value={form.receipt_width ?? '58'}
              onChange={(e) => set('receipt_width', e.target.value)}
            >
              <option value="58">58mm — narrow roll (POS-58)</option>
              <option value="80">80mm — wide roll (POS-80)</option>
            </Select>
          </div>
          <Input
            label="Blank paper after the receipt (mm)"
            type="number"
            min="0"
            max="80"
            step="5"
            value={form.receipt_feed_mm ?? '35'}
            onChange={(e) => set('receipt_feed_mm', e.target.value)}
            hint="Feeds the last line past the tear-off blade. Raise it if the footer stays inside the printer; lower it to use less paper."
          />
          <Textarea label="Receipt footer message" value={form.receipt_footer || ''} onChange={(e) => set('receipt_footer', e.target.value)} rows={2} />
        </div>
      </Card>

      <Card title="Loyalty">
        <Input
          label="Points earned per currency unit spent"
          type="number"
          min="0"
          step="0.1"
          value={form.loyalty_earn_rate || ''}
          onChange={(e) => set('loyalty_earn_rate', e.target.value)}
        />
      </Card>

      <div className="flex justify-end">
        <Button size="lg" onClick={save} disabled={saving}>
          {saving ? 'Saving…' : 'Save Settings'}
        </Button>
      </div>
    </div>
  );
}
