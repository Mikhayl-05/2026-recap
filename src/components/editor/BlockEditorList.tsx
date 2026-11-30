import { useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, Copy, GripVertical, ImagePlus, Plus, Trash2 } from 'lucide-react';
import type { MediaAsset, StoryBlock, StoryBlockType } from '../../types/archive';
import { TiptapRichEditor } from './TiptapRichEditor';
import { Button, Dialog, DialogContent, Input, Select, Textarea } from '../ui/primitives';
import { cn } from '../../lib/utils/cn';

const BLOCK_CATALOG: Array<{ type: StoryBlockType; label: string; hint: string }> = [
  { type: 'heading', label: 'Heading', hint: 'Judul bagian atau babak cerita' },
  { type: 'rich_text', label: 'Rich Text', hint: 'Paragraf naratif Tiptap' },
  { type: 'image', label: 'Image', hint: 'Satu foto dengan keterangan' },
  { type: 'gallery', label: 'Gallery', hint: 'Kumpulan foto dengan lightbox' },
  { type: 'video', label: 'Video', hint: 'Pemutar video MP4/WebM' },
  { type: 'quote', label: 'Quote', hint: 'Kutipan editorial' },
  { type: 'timeline', label: 'Timeline', hint: 'Kronologi waktu & peristiwa' },
  { type: 'divider', label: 'Divider', hint: 'Pemisah garis halus' },
  { type: 'highlight', label: 'Highlight', hint: 'Sorotan pelajaran/inti momen' },
  { type: 'statistics', label: 'Statistics', hint: 'Angka ringkasan tabular' },
  { type: 'audio', label: 'Audio', hint: 'Rekaman suara / musik' },
  { type: 'location', label: 'Location', hint: 'Nama tempat & koordinat' },
  { type: 'mood', label: 'Mood', hint: 'Suasana hati, energi, cuaca' },
  { type: 'spacer', label: 'Spacer', hint: 'Ruang napas vertikal' },
];

export function createDefaultBlock(type: StoryBlockType, orderIndex: number): StoryBlock {
  const id = `blk-${crypto.randomUUID().slice(0, 8)}`;
  switch (type) {
    case 'heading':
      return { id, block_type: 'heading', order_index: orderIndex, content: { text: 'Judul Bagian Baru', level: 2, kicker: '' }, config: { align: 'left' } };
    case 'rich_text':
      return { id, block_type: 'rich_text', order_index: orderIndex, content: { html: '<p></p>', drop_cap: false }, config: { measure: 'prose' } };
    case 'image':
      return { id, block_type: 'image', order_index: orderIndex, content: { url: '', alt: '', caption: '' }, config: { aspect: '16:9', full_bleed: false } };
    case 'gallery':
      return { id, block_type: 'gallery', order_index: orderIndex, content: { items: [], caption: '' }, config: { layout: 'grid-2' } };
    case 'video':
      return { id, block_type: 'video', order_index: orderIndex, content: { url: '', caption: '' }, config: { controls: true, autoplay: false } };
    case 'quote':
      return { id, block_type: 'quote', order_index: orderIndex, content: { text: 'Tuliskan kutipan di sini...', attribution: '' }, config: { variant: 'editorial' } };
    case 'timeline':
      return {
        id,
        block_type: 'timeline',
        order_index: orderIndex,
        content: {
          title: 'Kronologi',
          items: [{ id: `tl-${Date.now()}`, time: '09:00', title: 'Peristiwa Pertama', description: '' }],
        },
        config: {},
      };
    case 'divider':
      return { id, block_type: 'divider', order_index: orderIndex, content: { label: '' }, config: { style: 'hairline' } };
    case 'highlight':
      return { id, block_type: 'highlight', order_index: orderIndex, content: { title: 'Sorotan Penting', description: '', accent_style: 'gold' }, config: {} };
    case 'statistics':
      return {
        id,
        block_type: 'statistics',
        order_index: orderIndex,
        content: {
          title: 'Statistik',
          items: [{ id: `st-${Date.now()}`, label: 'Metrik', value: '10', unit: '' }],
        },
        config: { columns: 3 },
      };
    case 'audio':
      return { id, block_type: 'audio', order_index: orderIndex, content: { url: '', title: 'Judul Audio', artist: '', duration: '' }, config: {} };
    case 'location':
      return { id, block_type: 'location', order_index: orderIndex, content: { place_name: 'Nama Lokasi', region: '', coordinates: '' }, config: {} };
    case 'mood':
      return { id, block_type: 'mood', order_index: orderIndex, content: { mood: 'Tenang', energy: 'Stabil', weather: 'Cerah' }, config: {} };
    case 'spacer':
      return { id, block_type: 'spacer', order_index: orderIndex, content: {}, config: { size: 'md' } };
  }
}

interface SortableBlockCardProps {
  block: StoryBlock;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onUpdate: (next: StoryBlock) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onOpenMediaPicker: (cb: (asset: MediaAsset) => void) => void;
}

function SortableBlockCard({
  block,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onUpdate,
  onDuplicate,
  onDelete,
  onOpenMediaPicker,
}: SortableBlockCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const label = BLOCK_CATALOG.find((b) => b.type === block.block_type)?.label || block.block_type;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'border border-[var(--border-hairline)] bg-[var(--bg-elevated)] rounded-sm p-4 space-y-3 transition-colors hover:border-[#B99B69]/45',
        isDragging && 'opacity-75 ring-1 ring-[#B99B69] shadow-lg'
      )}
    >
      <div className="flex items-center justify-between gap-3 pb-2 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            aria-label={`Geser blok ${label}`}
            className="min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-grab active:cursor-grabbing touch-none"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4" />
          </button>
          <span className="font-mono-meta text-xs tracking-wider text-[#B99B69] truncate">{label.toUpperCase()}</span>
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            type="button"
            aria-label={`Naikkan blok ${label}`}
            disabled={!canMoveUp}
            onClick={onMoveUp}
            className="min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label={`Turunkan blok ${label}`}
            disabled={!canMoveDown}
            onClick={onMoveDown}
            className="min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label={`Duplikat blok ${label}`}
            onClick={onDuplicate}
            className="min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label={`Hapus blok ${label}`}
            onClick={onDelete}
            className="min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] flex items-center justify-center text-[var(--text-muted)] hover:text-[#8B2E2E] cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Block-specific editor fields */}
      {block.block_type === 'heading' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            placeholder="Kicker opsional"
            value={block.content.kicker || ''}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, kicker: e.target.value } })}
          />
          <Input
            placeholder="Teks judul"
            value={block.content.text}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, text: e.target.value } })}
            className="md:col-span-2"
          />
          <Select
            aria-label="Level heading"
            value={String(block.content.level)}
            onChange={(e) =>
              onUpdate({ ...block, content: { ...block.content, level: Number(e.target.value) as 1 | 2 | 3 } })
            }
          >
            <option value="1">H1 (Besar)</option>
            <option value="2">H2 (Sedang)</option>
            <option value="3">H3 (Kecil)</option>
          </Select>
          <Select
            aria-label="Perataan heading"
            value={block.config?.align || 'left'}
            onChange={(e) =>
              onUpdate({ ...block, config: { ...block.config, align: e.target.value as 'left' | 'center' } })
            }
          >
            <option value="left">Rata Kiri</option>
            <option value="center">Rata Tengah</option>
          </Select>
        </div>
      )}

      {block.block_type === 'rich_text' && (
        <div className="space-y-2">
          <TiptapRichEditor
            value={block.content.html}
            onChange={(html) => onUpdate({ ...block, content: { ...block.content, html } })}
          />
          <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(block.content.drop_cap)}
              onChange={(e) => onUpdate({ ...block, content: { ...block.content, drop_cap: e.target.checked } })}
            />
            <span>Aktifkan Drop Cap pada paragraf pertama</span>
          </label>
        </div>
      )}

      {block.block_type === 'image' && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              placeholder="URL gambar atau pilih dari Pustaka Media"
              value={block.content.url}
              onChange={(e) => onUpdate({ ...block, content: { ...block.content, url: e.target.value } })}
              className="flex-1"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                onOpenMediaPicker((asset) =>
                  onUpdate({
                    ...block,
                    content: {
                      ...block.content,
                      media_id: asset.id,
                      url: asset.url,
                      alt: block.content.alt || asset.alt_text || asset.original_name,
                      caption: block.content.caption || asset.caption,
                    },
                  })
                )
              }
            >
              <ImagePlus className="h-4 w-4" />
              <span>Pilih Media</span>
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input
              placeholder="Alt text"
              value={block.content.alt}
              onChange={(e) => onUpdate({ ...block, content: { ...block.content, alt: e.target.value } })}
            />
            <Input
              placeholder="Caption gambar"
              value={block.content.caption || ''}
              onChange={(e) => onUpdate({ ...block, content: { ...block.content, caption: e.target.value } })}
            />
            <Select
              aria-label="Rasio aspek"
              value={block.config?.aspect || '16:9'}
              onChange={(e) =>
                onUpdate({
                  ...block,
                  config: { ...block.config, aspect: e.target.value as '16:9' | '4:3' | '3:4' | 'auto' },
                })
              }
            >
              <option value="16:9">16:9 Sinematik</option>
              <option value="4:3">4:3 Editorial</option>
              <option value="3:4">3:4 Potret</option>
            </Select>
          </div>
        </div>
      )}

      {block.block_type === 'gallery' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Select
              aria-label="Tata letak galeri"
              value={block.config?.layout || 'grid-2'}
              onChange={(e) =>
                onUpdate({
                  ...block,
                  config: { ...block.config, layout: e.target.value as 'grid-2' | 'grid-3' | 'editorial' },
                })
              }
              className="w-full sm:w-44"
            >
              <option value="grid-2">2 Kolom</option>
              <option value="grid-3">3 Kolom</option>
              <option value="editorial">Editorial</option>
            </Select>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                onOpenMediaPicker((asset) =>
                  onUpdate({
                    ...block,
                    content: {
                      ...block.content,
                      items: [
                        ...block.content.items,
                        { media_id: asset.id, url: asset.url, caption: asset.caption || asset.original_name, alt: asset.alt_text },
                      ],
                    },
                  })
                )
              }
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Foto dari Pustaka</span>
            </Button>
          </div>
          <div className="space-y-2">
            {block.content.items.map((item, i) => (
              <div key={i} className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 sm:p-0 border sm:border-0 border-[var(--border-hairline)] rounded-sm">
                <Input
                  value={item.url}
                  placeholder="URL gambar"
                  onChange={(e) => {
                    const next = block.content.items.slice();
                    next[i] = { ...next[i], url: e.target.value };
                    onUpdate({ ...block, content: { ...block.content, items: next } });
                  }}
                />
                <Input
                  value={item.caption || ''}
                  placeholder="Keterangan"
                  onChange={(e) => {
                    const next = block.content.items.slice();
                    next[i] = { ...next[i], caption: e.target.value };
                    onUpdate({ ...block, content: { ...block.content, items: next } });
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Hapus item galeri"
                  onClick={() => {
                    const next = block.content.items.filter((_, idx) => idx !== i);
                    onUpdate({ ...block, content: { ...block.content, items: next } });
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
          <Input
            placeholder="Keterangan keseluruhan galeri"
            value={block.content.caption || ''}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, caption: e.target.value } })}
          />
        </div>
      )}

      {block.block_type === 'video' && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              placeholder="URL video MP4/WebM atau pilih dari Pustaka Media"
              value={block.content.url}
              onChange={(e) => onUpdate({ ...block, content: { ...block.content, url: e.target.value } })}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                onOpenMediaPicker((asset) =>
                  onUpdate({
                    ...block,
                    content: { ...block.content, media_id: asset.id, url: asset.url, caption: block.content.caption || asset.caption },
                  })
                )
              }
            >
              Pilih Video
            </Button>
          </div>
          <Input
            placeholder="Keterangan video"
            value={block.content.caption || ''}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, caption: e.target.value } })}
          />
        </div>
      )}

      {block.block_type === 'quote' && (
        <div className="space-y-2">
          <Textarea
            placeholder="Teks kutipan..."
            value={block.content.text}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, text: e.target.value } })}
          />
          <Input
            placeholder="Sumber / atribusi kutipan"
            value={block.content.attribution || ''}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, attribution: e.target.value } })}
          />
        </div>
      )}

      {block.block_type === 'timeline' && (
        <div className="space-y-3">
          <Input
            placeholder="Judul linimasa"
            value={block.content.title || ''}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, title: e.target.value } })}
          />
          {block.content.items.map((item, idx) => (
            <div key={item.id} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
              <Input
                placeholder="Jam"
                value={item.time}
                onChange={(e) => {
                  const next = block.content.items.slice();
                  next[idx] = { ...next[idx], time: e.target.value };
                  onUpdate({ ...block, content: { ...block.content, items: next } });
                }}
                className="md:col-span-2"
              />
              <Input
                placeholder="Judul momen"
                value={item.title}
                onChange={(e) => {
                  const next = block.content.items.slice();
                  next[idx] = { ...next[idx], title: e.target.value };
                  onUpdate({ ...block, content: { ...block.content, items: next } });
                }}
                className="md:col-span-4"
              />
              <Input
                placeholder="Deskripsi"
                value={item.description}
                onChange={(e) => {
                  const next = block.content.items.slice();
                  next[idx] = { ...next[idx], description: e.target.value };
                  onUpdate({ ...block, content: { ...block.content, items: next } });
                }}
                className="md:col-span-5"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Hapus item linimasa"
                onClick={() => {
                  const next = block.content.items.filter((_, i) => i !== idx);
                  onUpdate({ ...block, content: { ...block.content, items: next } });
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              onUpdate({
                ...block,
                content: {
                  ...block.content,
                  items: [
                    ...block.content.items,
                    { id: `tl-${Date.now()}`, time: '12:00', title: 'Peristiwa Baru', description: '' },
                  ],
                },
              })
            }
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah Baris Linimasa</span>
          </Button>
        </div>
      )}

      {block.block_type === 'divider' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            placeholder="Label pemisah opsional"
            value={block.content.label || ''}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, label: e.target.value } })}
          />
          <Select
            aria-label="Gaya pemisah"
            value={block.config?.style || 'hairline'}
            onChange={(e) =>
              onUpdate({
                ...block,
                config: { ...block.config, style: e.target.value as 'hairline' | 'ornament' | 'gold' },
              })
            }
          >
            <option value="hairline">Garis Halus</option>
            <option value="gold">Emas Antik</option>
          </Select>
        </div>
      )}

      {block.block_type === 'highlight' && (
        <div className="space-y-2">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <Input
              placeholder="Judul sorotan"
              value={block.content.title}
              onChange={(e) => onUpdate({ ...block, content: { ...block.content, title: e.target.value } })}
              className="md:col-span-2"
            />
            <Select
              aria-label="Gaya aksen"
              value={block.content.accent_style}
              onChange={(e) =>
                onUpdate({
                  ...block,
                  content: { ...block.content, accent_style: e.target.value as 'gold' | 'ivory' | 'charcoal' },
                })
              }
            >
              <option value="gold">Antique Gold</option>
              <option value="ivory">Warm Ivory</option>
              <option value="charcoal">Midnight Charcoal</option>
            </Select>
          </div>
          <Textarea
            placeholder="Deskripsi sorotan..."
            value={block.content.description}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, description: e.target.value } })}
          />
        </div>
      )}

      {block.block_type === 'statistics' && (
        <div className="space-y-3">
          <Input
            placeholder="Judul blok statistik"
            value={block.content.title || ''}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, title: e.target.value } })}
          />
          {block.content.items.map((st, idx) => (
            <div key={st.id} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
              <Input
                placeholder="Label"
                value={st.label}
                onChange={(e) => {
                  const next = block.content.items.slice();
                  next[idx] = { ...next[idx], label: e.target.value };
                  onUpdate({ ...block, content: { ...block.content, items: next } });
                }}
                className="md:col-span-5"
              />
              <Input
                placeholder="Nilai"
                value={st.value}
                onChange={(e) => {
                  const next = block.content.items.slice();
                  next[idx] = { ...next[idx], value: e.target.value };
                  onUpdate({ ...block, content: { ...block.content, items: next } });
                }}
                className="md:col-span-3"
              />
              <Input
                placeholder="Satuan"
                value={st.unit || ''}
                onChange={(e) => {
                  const next = block.content.items.slice();
                  next[idx] = { ...next[idx], unit: e.target.value };
                  onUpdate({ ...block, content: { ...block.content, items: next } });
                }}
                className="md:col-span-3"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Hapus metrik"
                onClick={() => {
                  const next = block.content.items.filter((_, i) => i !== idx);
                  onUpdate({ ...block, content: { ...block.content, items: next } });
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              onUpdate({
                ...block,
                content: {
                  ...block.content,
                  items: [...block.content.items, { id: `st-${Date.now()}`, label: 'Metrik Baru', value: '0', unit: '' }],
                },
              })
            }
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah Metrik</span>
          </Button>
        </div>
      )}

      {block.block_type === 'audio' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            placeholder="Judul audio"
            value={block.content.title}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, title: e.target.value } })}
          />
          <Input
            placeholder="URL file audio (mp3/ogg/wav)"
            value={block.content.url}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, url: e.target.value } })}
          />
          <Input
            placeholder="Artis / sumber"
            value={block.content.artist || ''}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, artist: e.target.value } })}
          />
          <Input
            placeholder="Durasi (misal 03:45)"
            value={block.content.duration || ''}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, duration: e.target.value } })}
          />
        </div>
      )}

      {block.block_type === 'location' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            placeholder="Nama tempat"
            value={block.content.place_name}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, place_name: e.target.value } })}
          />
          <Input
            placeholder="Kota / wilayah"
            value={block.content.region || ''}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, region: e.target.value } })}
          />
          <Input
            placeholder="Koordinat / waktu"
            value={block.content.coordinates || ''}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, coordinates: e.target.value } })}
          />
        </div>
      )}

      {block.block_type === 'mood' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            placeholder="Suasana hati"
            value={block.content.mood}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, mood: e.target.value } })}
          />
          <Input
            placeholder="Energi"
            value={block.content.energy || ''}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, energy: e.target.value } })}
          />
          <Input
            placeholder="Cuaca"
            value={block.content.weather || ''}
            onChange={(e) => onUpdate({ ...block, content: { ...block.content, weather: e.target.value } })}
          />
        </div>
      )}

      {block.block_type === 'spacer' && (
        <Select
          aria-label="Ukuran jarak"
          value={block.config?.size || 'md'}
          onChange={(e) =>
            onUpdate({ ...block, config: { ...block.config, size: e.target.value as 'sm' | 'md' | 'lg' } })
          }
          className="w-full sm:w-44"
        >
          <option value="sm">Kecil</option>
          <option value="md">Sedang</option>
          <option value="lg">Lebar</option>
        </Select>
      )}
    </div>
  );
}

interface BlockEditorListProps {
  blocks: StoryBlock[];
  onChange: (nextBlocks: StoryBlock[]) => void;
  mediaAssets: MediaAsset[];
}

export function BlockEditorList({ blocks, onChange, mediaAssets }: BlockEditorListProps) {
  const [pickerCallback, setPickerCallback] = useState<((asset: MediaAsset) => void) | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const reindex = (list: StoryBlock[]) => list.map((b, idx) => ({ ...b, order_index: idx }));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = blocks.findIndex((b) => b.id === active.id);
    const newIndex = blocks.findIndex((b) => b.id === over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      onChange(reindex(arrayMove(blocks, oldIndex, newIndex)));
    }
  };

  return (
    <div className="space-y-4">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-3">
            {blocks.map((blk, idx) => (
              <SortableBlockCard
                key={blk.id}
                block={blk}
                canMoveUp={idx > 0}
                canMoveDown={idx < blocks.length - 1}
                onMoveUp={() => {
                  if (idx <= 0) return;
                  onChange(reindex(arrayMove(blocks, idx, idx - 1)));
                }}
                onMoveDown={() => {
                  if (idx >= blocks.length - 1) return;
                  onChange(reindex(arrayMove(blocks, idx, idx + 1)));
                }}
                onUpdate={(updated) => {
                  const next = blocks.slice();
                  next[idx] = updated;
                  onChange(reindex(next));
                }}
                onDuplicate={() => {
                  const copy: StoryBlock = {
                    ...JSON.parse(JSON.stringify(blk)),
                    id: `blk-${crypto.randomUUID().slice(0, 8)}`,
                  };
                  const next = blocks.slice();
                  next.splice(idx + 1, 0, copy);
                  onChange(reindex(next));
                }}
                onDelete={() => {
                  onChange(reindex(blocks.filter((b) => b.id !== blk.id)));
                }}
                onOpenMediaPicker={(cb) => setPickerCallback(() => cb)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {/* Add Block Palette */}
      <div className="border border-dashed border-[var(--border-hairline)] p-4 rounded-sm space-y-3">
        <p className="font-mono-meta text-xs tracking-wider text-[var(--text-muted)]">
          TAMBAH BLOK KONTEN (14 TIPE TERSEDIA)
        </p>
        <div className="flex flex-wrap gap-2">
          {BLOCK_CATALOG.map((item) => (
            <button
              key={item.type}
              type="button"
              title={item.hint}
              onClick={() => onChange(reindex([...blocks, createDefaultBlock(item.type, blocks.length)]))}
              className="group inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 sm:py-1.5 text-xs rounded-sm hover:border-[#B99B69] hover:text-[#B99B69] hover:-translate-y-0.5 active:scale-[0.97] transition-all cursor-pointer"
            >
              <Plus className="h-3 w-3 transition-transform duration-200 group-hover:rotate-90" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Media Picker Dialog */}
      <Dialog open={Boolean(pickerCallback)} onOpenChange={(o) => !o && setPickerCallback(null)}>
        <DialogContent title="Pilih dari Pustaka Media">
          {mediaAssets.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] py-6 text-center">
              Belum ada media yang diunggah. Unggah file pada halaman Media di Studio Kreator terlebih dahulu.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[60vh] overflow-y-auto">
              {mediaAssets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    pickerCallback?.(asset);
                    setPickerCallback(null);
                  }}
                  className="border border-[var(--border-hairline)] p-2 rounded-sm hover:border-[#B99B69] text-left space-y-1.5 cursor-pointer"
                >
                  {asset.media_kind === 'image' ? (
                    <img
                      src={asset.url}
                      alt={asset.alt_text || asset.original_name}
                      className="w-full h-24 object-cover rounded-xs"
                    />
                  ) : (
                    <div className="w-full h-24 bg-[#171916] text-[#B99B69] flex items-center justify-center text-xs font-mono-meta rounded-xs">
                      VIDEO
                    </div>
                  )}
                  <p className="text-xs font-medium truncate">{asset.original_name}</p>
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
