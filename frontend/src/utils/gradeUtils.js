import { SCORE_CONSTRAINTS, SCORE_TYPES, TERMS } from '../constants/academicConstants';

export function isValidSchoolYear(value) {
    if (typeof value !== 'string') {
        return false;
    }
    const trimmed = value.trim();
    const match = /^(\d{4})-(\d{4})$/.exec(trimmed);
    if (!match) {
        return false;
    }
    const startYear = Number(match[1]);
    const endYear = Number(match[2]);
    return endYear === startYear + 1;
}

export function isValidTerm(value) {
    return TERMS.includes(value);
}

export function isValidScoreType(value) {
    return SCORE_TYPES.includes(value);
}

export function validateScoreInput(rawValue) {
    if (rawValue === '' || rawValue == null) {
        return { valid: true, isEmpty: true, value: null, error: '' };
    }

    const normalized = String(rawValue).trim().replace(',', '.');

    if (!/^-?\d+(\.\d+)?$/.test(normalized)) {
        return {
            valid: false,
            isEmpty: false,
            value: null,
            error: 'Điểm phải là số hợp lệ.',
        };
    }

    const decimalPart = normalized.split('.')[1];
    if (decimalPart && decimalPart.length > SCORE_CONSTRAINTS.MAX_DECIMALS) {
        return {
            valid: false,
            isEmpty: false,
            value: null,
            error: 'Điểm chỉ được tối đa 2 chữ số sau dấu thập phân.',
        };
    }

    const numericValue = Number(normalized);
    if (
        Number.isNaN(numericValue) ||
        numericValue < SCORE_CONSTRAINTS.MIN ||
        numericValue > SCORE_CONSTRAINTS.MAX
    ) {
        return {
            valid: false,
            isEmpty: false,
            value: null,
            error: 'Điểm phải nằm trong khoảng từ 0 đến 10.',
        };
    }

    return {
        valid: true,
        isEmpty: false,
        value: numericValue,
        error: '',
    };
}

export function formatScoreValue(score) {
    if (score === null || score === undefined || score === '') {
        return '—';
    }
    return String(score);
}