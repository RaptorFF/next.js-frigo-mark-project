"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createProduct,
  deleteProduct,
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

function ProductForm() {
  const router = useRouter();
  const [product, setProduct] = useState(emptyProduct);
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const previewUrls = imageFiles.map((file) => URL.createObjectURL(file));
    setImagePreviews(previewUrls);
    return () => previewUrls.forEach((url) => URL.revokeObjectURL(url));
  }, [imageFiles]);

  const updateProduct = (field, value) => {
    setProduct((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setSaving(true);
    setMessage("");
    setError("");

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
              console.error("Greška pri uklanjanju neuspelih slika:", cleanupError);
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
      setImageFiles([]);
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
        <label className="text-sm font-semibold text-gray-700 dark:text-slate-200">
          Slike proizvoda (do 10 slika; JPG, PNG ili WebP; do 5 MB po slici)
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            required
            onChange={(event) =>
              setImageFiles(Array.from(event.target.files ?? []))
            }
            className="mt-2 block w-full text-sm text-gray-700 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-semibold file:text-blue-700 dark:text-slate-200 dark:file:bg-slate-800 dark:file:text-sky-300"
          />
        </label>
      </div>

      {imagePreviews.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {imagePreviews.map((preview, index) => (
            <div
              key={preview}
              className="relative h-36 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800"
            >
              <Image
                src={preview}
                alt={`Pregled slike uređaja ${index + 1}`}
                fill
                unoptimized
                className="object-contain p-2"
              />
              <span className="absolute bottom-2 left-2 rounded bg-slate-950/70 px-2 py-1 text-xs font-semibold text-white">
                Slika {index + 1}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div aria-live="polite">
          {message && (
            <p role="status" className="text-sm font-medium text-green-700 dark:text-green-400">
              {message}
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-400">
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

  const updateField = (field, value) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const result = await updateProduct({ id: product.id, ...values });
      if (!result.success) {
        setError(result.error);
        return;
      }
      onSaved();
    } catch (saveError) {
      console.error("Greška pri izmeni proizvoda:", saveError);
      setError("Izmene proizvoda nisu sačuvane. Pokušajte ponovo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full basis-full space-y-4 border-t border-gray-200 pt-4 dark:border-slate-700"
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
      <p className="text-xs text-gray-500 dark:text-slate-400">
        Galerija slika ostaje nepromenjena.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {error ? (
          <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-400">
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
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleDelete = async (product) => {
    if (!window.confirm(`Obrisati proizvod ${product.brand} iz ponude?`)) return;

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
          <p role="status" className="text-sm font-medium text-green-700 dark:text-green-400">
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-400">
            {error}
          </p>
        )}

        {products.length === 0 ? (
          <p className="rounded-xl border border-dashed border-gray-300 p-6 text-gray-600 dark:border-slate-700 dark:text-slate-300">
            Još nema dodatih proizvoda.
          </p>
        ) : (
          <ul className="space-y-3">
            {products.map((product) => (
              <li
                key={product.id}
                className="flex flex-wrap items-center gap-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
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
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {product.brand}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-slate-300">
                    {product.category} · {product.price}
                    {product.images.length > 1 &&
                      ` · ${product.images.length} slika`}
                  </p>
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
                  disabled={deletingId === product.id}
                  className="rounded-lg border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-60 dark:border-blue-900 dark:text-sky-300 dark:hover:bg-slate-800"
                >
                  {editingId === product.id ? "Zatvori izmenu" : "Izmeni"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(product)}
                  disabled={deletingId === product.id}
                  className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950"
                >
                  {deletingId === product.id ? "Brisanje..." : "Obriši"}
                </button>
                {editingId === product.id && (
                  <ProductEditForm
                    key={product.id}
                    product={product}
                    onCancel={() => setEditingId(null)}
                    onSaved={() => {
                      setEditingId(null);
                      setMessage("Izmene proizvoda su sačuvane.");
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
