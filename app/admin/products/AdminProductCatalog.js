"use client";

import Image from "next/image";
import { FaArrowDown, FaArrowUp, FaTimes } from "react-icons/fa";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createProduct,
  deleteProduct,
  moveProduct,
  updateProduct,
} from "@/app/_actions/products";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { PRODUCT_CATEGORIES } from "@/app/_data/productCategories";

const acceptedImageTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const emptyProduct = {
  category: "Klima uređaji",
  brand: "",
  description: "",
  price: "",
};

function useProductGallery(initialImages, setError) {
  const [galleryItems, setGalleryItems] = useState(() =>
    initialImages.map((image) => ({
      key: image.image_path,
      type: "existing",
      image,
    })),
  );
  const previewUrls = useRef(new Set());

  useEffect(() => {
    const urls = previewUrls.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const addImages = (event) => {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (files.length === 0) return;

    const remainingSlots = 10 - galleryItems.length;
    if (files.length > remainingSlots) {
      setError(`Galerija može imati najviše 10 slika. Preostalo mesta: ${remainingSlots}.`);
      return;
    }

    if (files.some((file) => !acceptedImageTypes[file.type])) {
      setError("Slike moraju biti u JPG, PNG ili WebP formatu.");
      return;
    }

    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      setError("Svaka slika može biti veličine najviše 5 MB.");
      return;
    }

    const newItems = files.map((file) => {
      const preview = URL.createObjectURL(file);
      previewUrls.current.add(preview);
      return { key: crypto.randomUUID(), type: "new", file, preview };
    });
    setGalleryItems((current) => [...current, ...newItems]);
    setError("");
  };

  const moveImage = (index, direction) => {
    setGalleryItems((current) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= current.length) return current;
      const next = [...current];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
  };

  const removeImage = (item) => {
    if (item.type === "new") {
      URL.revokeObjectURL(item.preview);
      previewUrls.current.delete(item.preview);
    }
    setGalleryItems((current) =>
      current.filter((currentItem) => currentItem.key !== item.key),
    );
  };

  const clearGallery = () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrls.current.clear();
    setGalleryItems([]);
  };

  return { galleryItems, addImages, moveImage, removeImage, clearGallery };
}

function ProductGallery({ gallery, saving }) {
  const { galleryItems, addImages, moveImage, removeImage } = gallery;

  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-gray-700 dark:text-slate-200">
        Galerija ({galleryItems.length}/10). Prva slika je naslovna.
      </p>
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {galleryItems.map((item, index) => (
          <div
            key={item.key}
            className="relative h-32 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800"
          >
            <Image
              src={item.type === "existing" ? item.image.imageUrl : item.preview}
              alt={`Slika proizvoda ${index + 1}`}
              fill
              unoptimized
              className="object-contain p-2"
            />
            <span className="absolute bottom-2 left-2 rounded bg-slate-950/70 px-2 py-1 text-xs font-semibold text-white">
              Slika {index + 1}
            </span>
            <div className="absolute right-2 top-2 flex gap-1">
              <button
                type="button"
                aria-label={`Pomeri sliku ${index + 1} ranije`}
                onClick={() => moveImage(index, -1)}
                disabled={saving || index === 0}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/70 text-white hover:bg-slate-950 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FaArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Pomeri sliku ${index + 1} kasnije`}
                onClick={() => moveImage(index, 1)}
                disabled={saving || index === galleryItems.length - 1}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/70 text-white hover:bg-slate-950 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FaArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Ukloni sliku ${index + 1}`}
                onClick={() => removeImage(item)}
                disabled={saving}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-red-700 text-white hover:bg-red-800 disabled:opacity-60"
              >
                <FaTimes aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
      <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200">
        Dodaj slike (JPG, PNG ili WebP; do 5 MB po slici)
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={saving || galleryItems.length === 10}
          onChange={addImages}
          className="mt-2 block w-full text-sm text-gray-700 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-semibold file:text-blue-700 dark:text-slate-200 dark:file:bg-slate-800 dark:file:text-sky-300"
        />
      </label>
    </div>
  );
}

function ProductForm() {
  const router = useRouter();
  const [product, setProduct] = useState(emptyProduct);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const gallery = useProductGallery([], setError);

  const updateProduct = (field, value) => {
    setProduct((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setSaving(true);
    setMessage("");
    setError("");

    const imageFiles = gallery.galleryItems.map((item) => item.file);
    if (imageFiles.length < 1 || imageFiles.length > 10) {
      setError("Izaberite od 1 do 10 slika proizvoda.");
      setSaving(false);
      return;
    }

    if (imageFiles.some((file) => !acceptedImageTypes[file.type])) {
      setError("Slike moraju biti u JPG, PNG ili WebP formatu.");
      setSaving(false);
      return;
    }

    if (imageFiles.some((file) => file.size > 5 * 1024 * 1024)) {
      setError("Svaka slika može biti veličine najviše 5 MB.");
      setSaving(false);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    const uploadedPaths = [];

    try {
      for (const imageFile of imageFiles) {
        const imagePath = `${crypto.randomUUID()}.${acceptedImageTypes[imageFile.type]}`;
        const { error: uploadError } = await supabase.storage
          .from("climate-products")
          .upload(imagePath, imageFile, {
            cacheControl: "31536000",
            contentType: imageFile.type,
            upsert: false,
          });

        if (uploadError) {
          console.error("Greška pri otpremanju slike proizvoda:", uploadError);
          if (uploadedPaths.length > 0) {
            const { error: cleanupError } = await supabase.storage
              .from("climate-products")
              .remove(uploadedPaths);
            if (cleanupError) {
              console.error(
                "Greška pri uklanjanju neuspelih slika:",
                cleanupError,
              );
            }
          }
          setError("Slike nisu otpremljene. Pokušajte ponovo.");
          return;
        }

        uploadedPaths.push(imagePath);
      }

      const result = await createProduct({
        ...product,
        imagePaths: uploadedPaths,
      });
      if (!result.success) {
        const { error: cleanupError } = await supabase.storage
          .from("climate-products")
          .remove(uploadedPaths);
        if (cleanupError) {
          console.error("Greška pri uklanjanju neuspelih slika:", cleanupError);
        }
        setError(result.error);
        return;
      }

      setProduct(emptyProduct);
      gallery.clearGallery();
      form.reset();
      setMessage("Proizvod je dodat u ponudu.");
      router.refresh();
    } catch (saveError) {
      console.error("Greška pri dodavanju proizvoda:", saveError);
      if (uploadedPaths.length > 0) {
        const { error: cleanupError } = await supabase.storage
          .from("climate-products")
          .remove(uploadedPaths);
        if (cleanupError) {
          console.error("Greška pri uklanjanju neuspelih slika:", cleanupError);
        }
      }
      setError("Proizvod nije sačuvan. Pokušajte ponovo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-7"
    >
      <h2 className="text-xl font-bold text-gray-900 dark:text-white">
        Dodaj novi proizvod
      </h2>

      <div className="grid gap-5 md:grid-cols-2">
        <label className="text-sm font-semibold text-gray-700 dark:text-slate-200">
          Kategorija proizvoda
          <select
            value={product.category}
            onChange={(event) => updateProduct("category", event.target.value)}
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          >
            {PRODUCT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold text-gray-700 dark:text-slate-200">
          Marka i model
          <input
            value={product.brand}
            onChange={(event) => updateProduct("brand", event.target.value)}
            maxLength={100}
            required
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          />
        </label>
        <label className="text-sm font-semibold text-gray-700 dark:text-slate-200 md:col-span-2">
          Opis i specifikacije
          <textarea
            value={product.description}
            onChange={(event) =>
              updateProduct("description", event.target.value)
            }
            maxLength={1000}
            rows={4}
            required
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          />
        </label>
        <label className="text-sm font-semibold text-gray-700 dark:text-slate-200">
          Cena
          <input
            value={product.price}
            onChange={(event) => updateProduct("price", event.target.value)}
            maxLength={100}
            placeholder="npr. 49.990"
            required
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          />
        </label>
      </div>

      <ProductGallery gallery={gallery} saving={saving} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div aria-live="polite">
          {message && (
            <p
              role="status"
              className="text-sm font-medium text-green-700 dark:text-green-400"
            >
              {message}
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="text-sm font-medium text-red-700 dark:text-red-400"
            >
              {error}
            </p>
          )}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-600 px-5 py-3 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Dodavanje..." : "Dodaj u ponudu"}
        </button>
      </div>
    </form>
  );
}

function ProductEditForm({ product, onCancel, onSaved }) {
  const [values, setValues] = useState({
    category: product.category,
    brand: product.brand,
    description: product.description,
    price: product.price,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const gallery = useProductGallery(product.images, setError);
  const { galleryItems } = gallery;

  const updateField = (field, value) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    if (galleryItems.length < 1) {
      setError("Proizvod mora imati najmanje jednu sliku.");
      setSaving(false);
      return;
    }

    if (galleryItems.length > 10) {
      setError("Galerija može imati najviše 10 slika.");
      setSaving(false);
      return;
    }

    const newItems = galleryItems.filter((item) => item.type === "new");
    if (newItems.some((item) => !acceptedImageTypes[item.file.type])) {
      setError("Slike moraju biti u JPG, PNG ili WebP formatu.");
      setSaving(false);
      return;
    }

    if (newItems.some((item) => item.file.size > 5 * 1024 * 1024)) {
      setError("Svaka slika može biti veličine najviše 5 MB.");
      setSaving(false);
      return;
    }

    const uploadedPaths = [];
    const uploadedPathsByKey = new Map();
    const supabase =
      newItems.length > 0 ? createSupabaseBrowserClient() : null;

    try {
      if (supabase) {
        for (const item of newItems) {
          const imageFile = item.file;
          const imagePath = `${crypto.randomUUID()}.${acceptedImageTypes[imageFile.type]}`;
          const { error: uploadError } = await supabase.storage
            .from("climate-products")
            .upload(imagePath, imageFile, {
              cacheControl: "31536000",
              contentType: imageFile.type,
              upsert: false,
            });

          if (uploadError) {
            console.error(
              "Greška pri otpremanju nove slike proizvoda:",
              uploadError,
            );
            if (uploadedPaths.length > 0) {
              const { error: cleanupError } = await supabase.storage
                .from("climate-products")
                .remove(uploadedPaths);
              if (cleanupError) {
                console.error(
                  "Greška pri čišćenju neuspelog uploada:",
                  cleanupError,
                );
              }
            }
            setError("Nove slike nisu otpremljene. Pokušajte ponovo.");
            return;
          }

          uploadedPaths.push(imagePath);
          uploadedPathsByKey.set(item.key, imagePath);
        }
      }

      const imagePaths = galleryItems.map((item) =>
        item.type === "existing"
          ? item.image.image_path
          : uploadedPathsByKey.get(item.key),
      );
      const result = await updateProduct({
        id: product.id,
        ...values,
        existingImagePaths: product.images.map((image) => image.image_path),
        imagePaths,
      });
      if (!result.success) {
        if (supabase && uploadedPaths.length > 0) {
          const { error: cleanupError } = await supabase.storage
            .from("climate-products")
            .remove(uploadedPaths);
          if (cleanupError) {
            console.error(
              "Greška pri čišćenju neuspelog uploada:",
              cleanupError,
            );
          }
        }
        setError(result.error);
        return;
      }
      onSaved(result.warning);
    } catch (saveError) {
      console.error("Greška pri izmeni proizvoda:", saveError);
      if (supabase && uploadedPaths.length > 0) {
        const { error: cleanupError } = await supabase.storage
          .from("climate-products")
          .remove(uploadedPaths);
        if (cleanupError) {
          console.error("Greška pri čišćenju neuspelog uploada:", cleanupError);
        }
      }
      setError("Izmene proizvoda nisu sačuvane. Pokušajte ponovo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="col-span-2 w-full basis-full space-y-4 border-t border-gray-200 pt-4 dark:border-slate-700"
    >
      <div className="grid gap-4 md:grid-cols-2">
        <label className="text-sm font-semibold text-gray-700 dark:text-slate-200">
          Kategorija
          <select
            value={values.category}
            onChange={(event) => updateField("category", event.target.value)}
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          >
            {PRODUCT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold text-gray-700 dark:text-slate-200">
          Marka i model
          <input
            value={values.brand}
            onChange={(event) => updateField("brand", event.target.value)}
            maxLength={100}
            required
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          />
        </label>
        <label className="text-sm font-semibold text-gray-700 dark:text-slate-200 md:col-span-2">
          Opis i specifikacije
          <textarea
            value={values.description}
            onChange={(event) => updateField("description", event.target.value)}
            maxLength={1000}
            rows={4}
            required
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          />
        </label>
        <label className="text-sm font-semibold text-gray-700 dark:text-slate-200">
          Cena
          <input
            value={values.price}
            onChange={(event) => updateField("price", event.target.value)}
            maxLength={100}
            required
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          />
        </label>
      </div>
      <ProductGallery gallery={gallery} saving={saving} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        {error ? (
          <p
            role="alert"
            className="text-sm font-medium text-red-700 dark:text-red-400"
          >
            {error}
          </p>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Odustani
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? "Čuvanje..." : "Sačuvaj izmene"}
          </button>
        </div>
      </div>
    </form>
  );
}

export default function AdminProductCatalog({ products }) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState(null);
  const [movingId, setMovingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleDelete = async (product) => {
    if (!window.confirm(`Obrisati proizvod ${product.brand} iz ponude?`))
      return;

    setDeletingId(product.id);
    setError("");
    setMessage("");
    try {
      const result = await deleteProduct(
        product.id,
        product.images.map((image) => image.image_path),
      );
      if (!result.success) {
        setError(result.error);
        return;
      }
      setMessage(result.warning || "Proizvod je obrisan.");
      router.refresh();
    } catch (deleteError) {
      console.error("Greška pri brisanju proizvoda:", deleteError);
      setError("Proizvod nije obrisan. Pokušajte ponovo.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleMove = async (productId, direction) => {
    setMovingId(productId);
    setError("");
    setMessage("");

    try {
      const result = await moveProduct(productId, direction);
      if (!result.success) {
        setError(result.error);
        return;
      }

      setMessage("Redosled proizvoda je sačuvan.");
      router.refresh();
    } catch (moveError) {
      console.error("Greška pri promeni redosleda proizvoda:", moveError);
      setError("Redosled proizvoda nije sačuvan. Pokušajte ponovo.");
    } finally {
      setMovingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <ProductForm />

      <section aria-labelledby="saved-products-title" className="space-y-4">
        <h2
          id="saved-products-title"
          className="text-xl font-bold text-gray-900 dark:text-white"
        >
          Proizvodi u ponudi
        </h2>
        {message && (
          <p
            role="status"
            className="text-sm font-medium text-green-700 dark:text-green-400"
          >
            {message}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="text-sm font-medium text-red-700 dark:text-red-400"
          >
            {error}
          </p>
        )}

        {products.length === 0 ? (
          <p className="rounded-xl border border-dashed border-gray-300 p-6 text-gray-600 dark:border-slate-700 dark:text-slate-300">
            Još nema dodatih proizvoda.
          </p>
        ) : (
          <ul className="space-y-3">
            {products.map((product, index) => (
              <li
                key={product.id}
                className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-x-3 gap-y-3 rounded-xl border border-gray-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900 sm:flex sm:flex-wrap sm:gap-4 sm:p-4"
              >
                <div className="relative h-16 w-18 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800 sm:h-20 sm:w-24">
                  {product.images[0] && (
                    <Image
                      src={product.images[0].imageUrl}
                      alt={`${product.category} ${product.brand}`}
                      fill
                      unoptimized
                      className="object-contain p-1"
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="wrap-break-word font-semibold text-gray-900 dark:text-white">
                    {product.brand}
                  </p>
                  <p className="wrap-break-word text-sm text-gray-600 dark:text-slate-300">
                    {product.category} · {product.price}
                    {product.images.length > 1 &&
                      ` · ${product.images.length} slika`}
                  </p>
                </div>
                <div className="col-span-2 grid w-full grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 sm:ml-auto sm:flex sm:w-auto">
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Pomeri ${product.brand} nagore`}
                      onClick={() => handleMove(product.id, -1)}
                      disabled={index === 0 || movingId !== null}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <FaArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Pomeri ${product.brand} nadole`}
                      onClick={() => handleMove(product.id, 1)}
                      disabled={
                        index === products.length - 1 || movingId !== null
                      }
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <FaArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId((current) =>
                        current === product.id ? null : product.id,
                      );
                      setError("");
                      setMessage("");
                    }}
                    disabled={deletingId === product.id || movingId !== null}
                    className="flex w-full min-w-0 items-center justify-center whitespace-nowrap rounded-lg border border-blue-200 px-2 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-60 dark:border-blue-900 dark:text-sky-300 dark:hover:bg-slate-800 sm:w-32 sm:flex-none sm:px-4 sm:text-sm"
                  >
                    {editingId === product.id ? "Zatvori izmenu" : "Izmeni"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(product)}
                    disabled={deletingId === product.id || movingId !== null}
                    className="flex w-full min-w-0 items-center justify-center whitespace-nowrap rounded-lg border border-red-200 px-2 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950 sm:w-32 sm:flex-none sm:px-4 sm:text-sm"
                  >
                    {deletingId === product.id ? "Brisanje..." : "Obriši"}
                  </button>
                </div>
                {editingId === product.id && (
                  <ProductEditForm
                    key={product.id}
                    product={product}
                    onCancel={() => setEditingId(null)}
                    onSaved={(warning) => {
                      setEditingId(null);
                      setMessage(warning || "Izmene proizvoda su sačuvane.");
                      router.refresh();
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
