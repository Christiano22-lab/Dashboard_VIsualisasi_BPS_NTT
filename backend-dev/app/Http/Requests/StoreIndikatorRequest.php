<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreIndikatorRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true; // Authorization handled by middleware
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'kode' => [
                'required',
                'string',
                'regex:/^[a-z0-9]+(-[a-z0-9]+)*$/',
                'unique:indikator,kode',
                'max:50'
            ],
            'nama' => 'required|string|max:255',
            'kategori' => 'required|in:inflasi,ntp,nilai_tukar,ekonomi,demografi,sosial',
            'satuan' => 'nullable|string|max:50',
            'deskripsi' => 'nullable|string',
            'has_vervar' => 'boolean',
        ];
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'kode.regex' => 'Format kode tidak valid. Gunakan lowercase, angka, dan dash (-).',
            'kode.unique' => 'Kode indikator sudah digunakan.',
            'kategori.in' => 'Kategori tidak valid.',
        ];
    }
}
