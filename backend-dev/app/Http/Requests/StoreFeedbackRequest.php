<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreFeedbackRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        // Strip HTML tags untuk mencegah XSS
        $this->merge([
            'nama' => strip_tags($this->nama ?? ''),
            'nama_instansi' => strip_tags($this->nama_instansi ?? ''),
            'pesan' => strip_tags($this->pesan ?? ''),
        ]);
    }

    public function rules(): array
    {
        return [
            'email' => 'required|email|max:100',
            'nama' => 'required|string|max:100',
            'nama_instansi' => 'required|string|max:150',
            'pesan' => 'required|string|min:10|max:1000',
            'website' => 'nullable|max:0', // Honeypot field - harus kosong (anti-bot)
        ];
    }

    public function messages(): array
    {
        return [
            'email.required' => 'Email wajib diisi',
            'email.email' => 'Format email tidak valid',
            'email.max' => 'Email maksimal 100 karakter',
            'nama.required' => 'Nama wajib diisi',
            'nama.max' => 'Nama maksimal 100 karakter',
            'nama_instansi.required' => 'Nama instansi wajib diisi',
            'nama_instansi.max' => 'Nama instansi maksimal 150 karakter',
            'pesan.required' => 'Pesan wajib diisi',
            'pesan.min' => 'Pesan minimal 10 karakter',
            'pesan.max' => 'Pesan maksimal 1000 karakter',
        ];
    }
}
