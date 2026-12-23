import {
    CURRENCY_CODES,
    type CurrencyCode,
} from "../types/application";

import {
    countActivePayFilters,
    ctcIsInLakhs,
    EMPTY_PAY_FILTER,
    isInvalidLimit,
    readPayFilter,
    type PayFilterInput,
    type PayLimitField,
} from "../utils/payFilter";

import "./PayFilterFields.css";

type PayFilterFieldsProps = {
    value: PayFilterInput;
    onChange: (next: PayFilterInput) => void;
};

export default function PayFilterFields({
    value,
    onChange,
}: PayFilterFieldsProps) {
    const ctcUnit = ctcIsInLakhs(value.currency) ? "lakhs/year" : "per year";
    const isActive = countActivePayFilters(readPayFilter(value)) > 0;

    const hasInvalidLimit = [
        value.stipendMin,
        value.stipendMax,
        value.ctcMin,
        value.ctcMax,
    ].some(isInvalidLimit);

    function renderLimit(
        field: PayLimitField,
        label: string,
        placeholder: string,
    ) {
        const invalid = isInvalidLimit(value[field]);

        return (
            <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                aria-label={label}
                aria-invalid={invalid}
                aria-describedby={invalid ? "pay-filter-error" : undefined}
                placeholder={placeholder}
                value={value[field]}
                onChange={(event) =>
                    onChange({ ...value, [field]: event.target.value })
                }
            />
        );
    }

    return (
        <>
            <label className="pay-filter-group">
                <span>Pay currency</span>
                <select
                    value={value.currency}
                    onChange={(event) =>
                        // The same number means something different in another
                        // currency, so the old limits are cleared.
                        onChange({
                            ...EMPTY_PAY_FILTER,
                            currency: event.target.value as CurrencyCode,
                        })
                    }
                >
                    {CURRENCY_CODES.map((code) => (
                        <option key={code} value={code}>
                            {code}
                        </option>
                    ))}
                </select>
            </label>

            <fieldset className="pay-filter-group">
                <legend>Stipend (per month)</legend>
                <div className="pay-filter-range">
                    {renderLimit("stipendMin", "Minimum stipend per month", "Min")}
                    <span aria-hidden="true">–</span>
                    {renderLimit("stipendMax", "Maximum stipend per month", "Max")}
                </div>
            </fieldset>

            <fieldset className="pay-filter-group">
                <legend>CTC ({ctcUnit})</legend>
                <div className="pay-filter-range">
                    {renderLimit("ctcMin", `Minimum CTC, ${ctcUnit}`, "Min")}
                    <span aria-hidden="true">–</span>
                    {renderLimit("ctcMax", `Maximum CTC, ${ctcUnit}`, "Max")}
                </div>
            </fieldset>

            {hasInvalidLimit && (
                <p
                    id="pay-filter-error"
                    className="pay-filter-note pay-filter-note--error"
                    role="alert"
                >
                    Use numbers only, such as 12 or 12.5. The highlighted limit
                    is being ignored.
                </p>
            )}

            {isActive && (
                <p className="pay-filter-note">
                    Showing {value.currency} applications only. Other currencies
                    and entries marked TBD or NA are hidden.
                </p>
            )}
        </>
    );
}
