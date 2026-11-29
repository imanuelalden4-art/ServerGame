<?php

namespace App\Support;

class Validate
{
    public static function check(array $data, array $rules): array
    {
        $violations = [];

        foreach ($rules as $field => $rule) {
            $value = $data[$field] ?? null;

            if (($rule['required'] ?? false) && ($value === null || $value === '')) {
                $violations[$field] = ['message' => 'required'];
                continue;
            }
            if ($value === null) {
                continue;
            }

            $len = mb_strlen((string) $value);

            if (isset($rule['min']) && $len < $rule['min']) {
                $violations[$field] = ['message' => "must be at least {$rule['min']} characters long"];
            } elseif (isset($rule['max']) && $len > $rule['max']) {
                $violations[$field] = ['message' => "must be at most {$rule['max']} characters long"];
            }
        }

        return $violations;
    }

    public static function fail(array $violations)
    {
        return response()->json([
            'status' => 'invalid',
            'message' => 'Request body is not valid.',
            'violations' => $violations,
        ], 400);
    }
}