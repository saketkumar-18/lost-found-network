'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Info, Loader2, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';
import { useMe } from '@/lib/me-context';
import { apiFetch } from '@/lib/client';
import { lostReportSchema, foundReportSchema } from '@/lib/validation';

interface Category {
  id: string;
  slug: string;
  name: string;
  icon: string | null;
}

type FormValues = z.infer<typeof lostReportSchema>;

export default function ReportForm({ kind }: { kind: 'lost' | 'found' }) {
  const router = useRouter();
  const toast = useToast();
  const { user, loading } = useMe();
  const [categories, setCategories] = useState<Category[]>([]);
  const [locating, setLocating] = useState(false);
  const [locationHint, setLocationHint] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const schema = kind === 'lost' ? lostReportSchema : foundReportSchema;
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema as z.ZodType<FormValues>),
    defaultValues: {
      categorySlug: '',
      title: '',
      description: '',
      color: '',
      brand: '',
      model: '',
      distinguishing: '',
      placeName: '',
      area: '',
      city: '',
      eventDate: new Date(),
      ...(kind === 'lost' ? { rewardInfo: '' } : {}),
    },
  });

  const locationValue = watch('location');

  useEffect(() => {
    apiFetch<{ categories: Category[] }>('/api/categories').then((d) =>
      setCategories(d.categories),
    );
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user) router.push(`/login?redirect=/report-${kind}`);
  }, [user, loading, router, kind]);

  function useMyLocation() {
    if (!navigator.geolocation) {
      setLocationHint('Geolocation is not supported by this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setValue('location', { lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocationHint(
          'Location captured and rounded to ~1 km for your privacy. Never exact.',
        );
        setLocating(false);
      },
      () => {
        setLocationHint('Could not get your location. Enter nearest place manually below.');
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  }

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    try {
      const created = await apiFetch<{ report: { id: string } }>(
        `/api/reports?kind=${kind === 'lost' ? 'LOST' : 'FOUND'}`,
        { method: 'POST', body: JSON.stringify(values) },
      );
      if (photo) {
        const fd = new FormData();
        fd.append('image', photo);
        await apiFetch(`/api/reports/${created.report.id}/images`, { method: 'POST', body: fd });
      }
      toast(
        kind === 'lost'
          ? 'Lost report published. We will notify you of potential matches.'
          : 'Found report published. Thank you for helping the community.',
        'success',
      );
      router.push(`/reports/${created.report.id}`);
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{kind === 'lost' ? 'Report a lost item' : 'Report a found item'}</CardTitle>
          <p className="text-sm text-slate-500">
            {kind === 'lost'
              ? 'Tell the community what you lost. We only ever share an approximate location.'
              : 'Found something? Describe it so the owner can identify it. Avoid publishing exact addresses.'}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="category">Category *</Label>
            <Select id="category" {...register('categorySlug')}>
              <option value="">Select a category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </Select>
            {errors.categorySlug && (
              <p className="mt-1 text-xs text-red-600">{errors.categorySlug.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              placeholder={kind === 'lost' ? 'e.g. Black Samsung Galaxy phone' : 'e.g. Brown leather wallet found'}
              {...register('title')}
            />
            {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
          </div>

          <div>
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              rows={4}
              placeholder="Describe the item, where you lost/found it, and any context. Do NOT include private identifying details that only the owner should know."
              {...register('description')}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="color">Colour</Label>
              <Input id="color" placeholder="Black" {...register('color')} />
            </div>
            <div>
              <Label htmlFor="brand">Brand</Label>
              <Input id="brand" placeholder="Samsung" {...register('brand')} />
            </div>
            <div>
              <Label htmlFor="model">Model</Label>
              <Input id="model" placeholder="Galaxy A54" {...register('model')} />
            </div>
          </div>

          <div>
            <Label htmlFor="distinguishing">Distinguishing features</Label>
            <Input
              id="distinguishing"
              placeholder="Stickers, scratches, keychain... (kept for matching, not shown publicly for found items)"
              {...register('distinguishing')}
            />
            {errors.distinguishing && (
              <p className="mt-1 text-xs text-red-600">{errors.distinguishing.message}</p>
            )}
          </div>

          {kind === 'lost' && (
            <div>
              <Label htmlFor="rewardInfo">Reward (optional)</Label>
              <Input id="rewardInfo" placeholder="e.g. Small reward offered" {...register('rewardInfo')} />
              {errors.rewardInfo && (
                <p className="mt-1 text-xs text-red-600">{errors.rewardInfo.message}</p>
              )}
            </div>
          )}

          <div>
            <Label htmlFor="eventDate">{kind === 'lost' ? 'Date lost *' : 'Date found *'}</Label>
            <Input
              id="eventDate"
              type="datetime-local"
              {...register('eventDate')}
              max={new Date().toISOString().slice(0, 16)}
            />
            {errors.eventDate && (
              <p className="mt-1 text-xs text-red-600">{errors.eventDate.message}</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin size={18} className="text-brand-600" /> Approximate location
          </CardTitle>
          <p className="text-sm text-slate-500">
            We never store or display exact GPS. Coordinates are rounded to ~1 km.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <Button type="button" variant="outline" onClick={useMyLocation} disabled={locating}>
              {locating ? <Loader2 className="animate-spin" size={16} /> : <MapPin size={16} />}
              Use my approximate location
            </Button>
            {locationValue?.lat !== undefined && locationValue?.lat !== null && (
              <span className="text-xs text-slate-500">
                lat ~{Number(locationValue.lat).toFixed(2)}, lng ~{Number(locationValue.lng).toFixed(2)}
              </span>
            )}
          </div>
          {locationHint && (
            <p className="flex items-start gap-1 rounded-md bg-brand-50 p-2 text-xs text-brand-800">
              <Info size={14} className="mt-0.5 shrink-0" /> {locationHint}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="placeName">Nearest place *</Label>
              <Input
                id="placeName"
                placeholder="Near Mall Road shops"
                {...register('placeName')}
              />
              {errors.placeName && (
                <p className="mt-1 text-xs text-red-600">{errors.placeName.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="area">Area</Label>
              <Input id="area" placeholder="The Ridge" {...register('area')} />
            </div>
          </div>
          <div>
            <Label htmlFor="city">City *</Label>
            <Input id="city" placeholder="Shimla" {...register('city')} />
            {errors.city && <p className="mt-1 text-xs text-red-600">{errors.city.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="lat">Latitude *</Label>
              <Input id="lat" type="number" step="0.0001" placeholder="31.10" {...register('location.lat', { valueAsNumber: true })} />
              {errors.location?.lat && <p className="mt-1 text-xs text-red-600">Required</p>}
            </div>
            <div>
              <Label htmlFor="lng">Longitude *</Label>
              <Input id="lng" type="number" step="0.0001" placeholder="77.17" {...register('location.lng', { valueAsNumber: true })} />
              {errors.location?.lng && <p className="mt-1 text-xs text-red-600">Required</p>}
            </div>
          </div>
          <p className="text-xs text-slate-400">
            Tip: use the &quot;Use my approximate location&quot; button, or look up nearby
            coordinates on openstreetmap.org.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Photo (optional)</CardTitle>
        </CardHeader>
        <CardContent>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
          />
          <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
            Choose photo
          </Button>
          {photo && (
            <span className="ml-2 text-sm text-slate-600">
              {photo.name} ({(photo.size / 1024).toFixed(0)} KB)
            </span>
          )}
          <p className="mt-2 text-xs text-slate-400">
            Max 6 MB. JPEG/PNG/WebP. GPS metadata is stripped automatically.
          </p>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting && <Loader2 className="animate-spin" size={18} />}
          {kind === 'lost' ? 'Publish lost report' : 'Publish found report'}
        </Button>
        <p className="text-xs text-slate-500">
          By publishing you agree to our safety guidelines. Spam and fraudulent claims are moderated.
        </p>
      </div>
    </form>
  );
}
