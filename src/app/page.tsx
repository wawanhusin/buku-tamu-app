"use client";

import { useState, useRef, useCallback } from "react";
import Webcam from "react-webcam";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export default function Home() {
  const webcamRef = useRef<Webcam>(null);
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [name, setName] = useState<string>("");
  const [agency, setAgency] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const capture = useCallback(() => {
    if (webcamRef.current) {
      const imageSrc = webcamRef.current.getScreenshot();
      setImgSrc(imageSrc);
    }
  }, [webcamRef]);

  const retake = () => setImgSrc(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!imgSrc) return alert("Mohon ambil foto terlebih dahulu!");

      const photoFile = await fetch(imgSrc).then((res) => res.blob());
      const fileName = `tamu-${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from("guest-photos")
        .upload(fileName, photoFile);

      if (uploadError) throw uploadError;

      const photoUrl = `${supabaseUrl}/storage/v1/object/public/guest-photos/${fileName}`;

      const { error: dbError } = await supabase
        .from("guests")
        .insert([{ name: name, agency: agency, photo_url: photoUrl }]);

      if (dbError) throw dbError;

      alert("✅ Tamu berhasil didaftarkan!");
      
      setName("");
      setAgency("");
      setImgSrc(null);

    } catch (error) {
      // PERBAIKAN: Hapus ': any'
      console.error(error);
      
      // Kita ambil pesan error dengan aman
      let errorMessage = "Unknown error";
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      alert("❌ Gagal menyimpan: " + errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md">
        <h1 className="text-2xl font-bold text-center mb-6 text-gray-800">
          Buku Tamu Digital
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-black rounded-lg overflow-hidden relative min-h-[250px] flex items-center justify-center">
            {imgSrc ? (
              <img src={imgSrc} alt="Preview" className="w-full" />
            ) : (
              <Webcam
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                className="w-full"
              />
            )}
          </div>

          <div className="text-center">
            {imgSrc ? (
              <button
                type="button"
                onClick={retake}
                className="text-red-500 text-sm font-semibold hover:underline"
              >
                Ambil Ulang Foto
              </button>
            ) : (
              <button
                type="button"
                onClick={capture}
                className="bg-blue-600 text-white px-6 py-2 rounded-full font-bold hover:bg-blue-700 transition"
              >
                📸 Jepret Foto
              </button>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Nama Lengkap</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 block w-full border border-gray-300 rounded-md p-2 text-gray-900"
              placeholder="Contoh: Budi Santoso"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Instansi / Alamat</label>
            <input
              type="text"
              required
              value={agency}
              onChange={(e) => setAgency(e.target.value)}
              className="mt-1 block w-full border border-gray-300 rounded-md p-2 text-gray-900"
              placeholder="Contoh: PT Maju Jaya"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3 rounded-lg font-bold text-white transition ${
              loading ? "bg-gray-400 cursor-not-allowed" : "bg-green-600 hover:bg-green-700"
            }`}
          >
            {loading ? "Sedang Menyimpan..." : "Simpan Kehadiran"}
          </button>
        </form>

        <div className="mt-6 text-center border-t pt-4">
          <a href="/admin" className="text-sm text-blue-600 hover:text-blue-800 font-medium">
            &rarr; Lihat Daftar Hadir (Admin)
          </a>
        </div>
      </div>
    </div>
  );
}