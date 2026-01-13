<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use App\Models\Indikator;

class StoreManualDataRequest extends FormRequest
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
        $rules = [
            'indikator_id' => 'required|exists:indikator,id',
            'wilayah_id' => 'required|exists:wilayah,id',
            'periode_id' => 'required|exists:periode,id',
            'nilai' => 'required|numeric',
            'satuan' => 'nullable|string|max:50',
            'notes' => 'nullable|string',
        ];

        // Conditional validation for vervar
        if ($this->indikator_id) {
            $indikator = Indikator::find($this->indikator_id);

            if ($indikator && $indikator->has_vervar) {
                $rules['vervar_value'] = 'required|string|max:20';
            }
        }

        return $rules;
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'indikator_id.required' => 'Indikator harus dipilih.',
            'indikator_id.exists' => 'Indikator tidak ditemukan.',
            'wilayah_id.required' => 'Wilayah harus dipilih.',
            'wilayah_id.exists' => 'Wilayah tidak ditemukan.',
            'periode_id.required' => 'Periode harus dipilih.',
            'periode_id.exists' => 'Periode tidak ditemukan.',
            'nilai.required' => 'Nilai harus diisi.',
            'nilai.numeric' => 'Nilai harus berupa angka.',
            'vervar_value.required' => 'Vervar harus dipilih untuk indikator ini.',
        ];
    }
}
