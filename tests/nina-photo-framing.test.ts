import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

const source = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('the public storefront never defaults to cropping or passive magnification', () => {
  const css = source('src/styles/nina.css');
  assert.doesNotMatch(css, /object-fit\s*:\s*cover/);
  assert.match(css, /\.nina-hero-photo>img\{[^}]*object-fit:contain/);
  assert.match(css, /\.nina-card-image img[^{}]*\{[^}]*object-fit:contain/);
  assert.match(css, /\.nina-detail-image img[^{}]*\{[^}]*object-fit:contain/);
  assert.match(css, /\.nina-thumbnails img[^{}]*\{[^}]*object-fit:contain/);
  assert.doesNotMatch(css, /:hover[^{}]*\{[^}]*transform:scale/);
  assert.match(css, /\.nina-detail-image\.is-zoomed img\{[^}]*transform:scale/);
});
test('all dress and gallery photo components use contain, including admin previews', () => {
  for (const filename of ['src/components/GalleryPhotos.tsx','src/components/GallerySection.tsx','src/components/HeroSlider.tsx','src/components/Catalog.tsx','src/components/ModalPacoteFotos.tsx','src/components/ModalPhotos.tsx','src/components/Testimonials.tsx','src/components/admin/GalleryForm.tsx','src/pages/admin/colecoes.tsx','src/pages/admin/pacotes.tsx']) {
    assert.doesNotMatch(source(filename), /object-cover|objectFit\s*[:=]\s*["']cover|hover:scale-105/, filename);
  }
  const gallery = source('src/components/NinaGallery.tsx');
  assert.match(gallery, /nina-detail-photo-tools/);
  assert.match(gallery, /setZoom\(false\)/);
  assert.match(gallery, /Reduzir foto/);
});
