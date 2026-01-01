import {HTMLInputTypeAttribute, MouseEventHandler, PropsWithChildren, useId} from "react";
import {ButtonProps} from "@headlessui/react";
import {createFormHook, createFormHookContexts} from "@tanstack/react-form";
import {ChevronDownIcon, ExclamationCircleIcon} from "@heroicons/react/20/solid";
import {clsx} from "clsx";

interface InputProps {
    label: string,
    disabled?: boolean,
    id?: string,
    className?: string
}

interface TextProps extends InputProps {
    placeholder: string | undefined,
    required?: boolean
}

const { fieldContext, formContext, useFieldContext } = createFormHookContexts()

const TextInput = ({
                                                label,
                                                placeholder,
                                                type,
                                                disabled
                                            }: TextProps & {
    type: HTMLInputTypeAttribute
}) => {
    const id = useId();
    const field = useFieldContext<string>();
    const value = field.state.value ?? '';
    const error = field.state.meta.errors[0];
    const hasError = !!error;
    return <div>
        <label htmlFor={id} className="block text-sm/6 font-medium text-gray-900 dark:text-white">
            { label }
        </label>
        <div className="mt-2 grid grid-cols-1">
            <input
                id={id}
                name={field.name}
                type={type}
                value={value}
                onChange={(e) => {
                    field.handleChange(e.target.value);
                }}
                onBlur={field.handleBlur}
                placeholder={ placeholder }
                disabled={ disabled }
                className={clsx(
                    "col-start-1 row-start-1 block w-full rounded-md bg-white py-1.5 pl-3 text-base outline-1 -outline-offset-1 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 sm:text-sm/6 dark:bg-white/5 dark:outline-white/10 dark:placeholder:text-gray-500",
                    hasError
                        ? "pr-10 text-red-900 outline-red-300 placeholder:text-red-300 focus:outline-red-600 sm:pr-9 dark:text-red-400 dark:outline-red-500/50 dark:placeholder:text-red-400/70 dark:focus:outline-red-400"
                        : "pr-3 text-gray-900 outline-gray-300 focus:outline-indigo-600 dark:text-white dark:focus:outline-indigo-500",
                    {"cursor-not-allowed": disabled}
                )}
                aria-invalid={hasError}
                aria-describedby={hasError ? `${id}-error` : undefined}
            />
            {hasError && (
                <ExclamationCircleIcon
                    aria-hidden="true"
                    className="pointer-events-none col-start-1 row-start-1 mr-3 size-5 self-center justify-self-end text-red-500 sm:size-4 dark:text-red-400"
                />
            )}
        </div>
        {hasError && (
            <p id={`${id}-error`} className="mt-2 text-sm text-red-600 dark:text-red-400" role="alert">
                {error}
            </p>
        )}
    </div>
}

const TextArea = ({
                                                label,
                                                placeholder,
                                                disabled
                                            }: TextProps) => {
    const id = useId();
    const field = useFieldContext<string>();
    const value = field.state.value ?? '';
    const error = field.state.meta.errors[0];
    const hasError = !!error;
    return <div>
        <label htmlFor={id} className="block text-sm/6 font-medium text-gray-900 dark:text-white">
            { label }
        </label>
        <div className="mt-2 grid grid-cols-1">
            <textarea
                id={id}
                name={field.name}
                value={value}
                onChange={(e) => {
                    field.handleChange(e.target.value);
                }}
                onBlur={field.handleBlur}
                placeholder={ placeholder }
                disabled={ disabled }
                className={clsx(
                    "col-start-1 row-start-1 block w-full rounded-md bg-white py-1.5 pl-3 text-base outline-1 -outline-offset-1 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 sm:text-sm/6 dark:bg-white/5 dark:outline-white/10 dark:placeholder:text-gray-500",
                    hasError
                        ? "pr-10 text-red-900 outline-red-300 placeholder:text-red-300 focus:outline-red-600 sm:pr-9 dark:text-red-400 dark:outline-red-500/50 dark:placeholder:text-red-400/70 dark:focus:outline-red-400"
                        : "pr-3 text-gray-900 outline-gray-300 focus:outline-indigo-600 dark:text-white dark:focus:outline-indigo-500",
                    {"cursor-not-allowed": disabled}
                )}
                aria-invalid={hasError}
                aria-describedby={hasError ? `${id}-error` : undefined}
            />
            {hasError && (
                <ExclamationCircleIcon
                    aria-hidden="true"
                    className="pointer-events-none col-start-1 row-start-1 mr-3 size-5 self-center justify-self-end text-red-500 sm:size-4 dark:text-red-400"
                />
            )}
        </div>
        {hasError && (
            <p id={`${id}-error`} className="mt-2 text-sm text-red-600 dark:text-red-400" role="alert">
                {error}
            </p>
        )}
    </div>
}

interface Option {
    value: string;
    label: string;
}

const SelectInput = ({options, label, id}: {options: Option[]} & InputProps) => {
    const field = useFieldContext<string>();
    const value = field.state.value ?? '';
    const error = field.state.meta.errors[0];
    const hasError = !!error;
    const selectId = id || `select-${field.name}`;
    return (
        <div>
            <label htmlFor={selectId} className="block text-sm/6 font-medium text-gray-900 dark:text-white">
                {label}
            </label>
            <div className="mt-2 grid grid-cols-1">
                <select
                    id={selectId}
                    name={field.name}
                    value={value}
                    onChange={(e) => {
                        field.handleChange(e.target.value);
                    }}
                    onBlur={field.handleBlur}
                    className={clsx(
                        "col-start-1 row-start-1 w-full appearance-none rounded-md bg-white py-1.5 pl-3 text-base outline-1 -outline-offset-1 focus-visible:outline-2 focus-visible:-outline-offset-2 sm:text-sm/6 dark:bg-white/5 dark:outline-white/10 dark:*:bg-gray-800",
                        hasError
                            ? "pr-10 text-red-900 outline-red-300 focus-visible:outline-red-600 sm:pr-9 dark:text-red-400 dark:outline-red-500/50 dark:focus-visible:outline-red-400"
                            : "pr-8 text-gray-900 outline-gray-300 focus-visible:outline-indigo-600 dark:text-white dark:focus-visible:outline-indigo-500",
                    )}
                    aria-invalid={hasError}
                    aria-describedby={hasError ? `${selectId}-error` : undefined}
                >
                    {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
                {hasError ? (
                    <ExclamationCircleIcon
                        aria-hidden="true"
                        className="pointer-events-none col-start-1 row-start-1 mr-3 size-5 self-center justify-self-end text-red-500 sm:size-4 dark:text-red-400"
                    />
                ) : (
                    <ChevronDownIcon
                        aria-hidden="true"
                        className="pointer-events-none col-start-1 row-start-1 mr-2 size-5 self-center justify-self-end text-gray-500 sm:size-4 dark:text-gray-400"
                    />
                )}
            </div>
            {hasError && (
                <p id={`${selectId}-error`} className="mt-2 text-sm text-red-600 dark:text-red-400" role="alert">
                    {error}
                </p>
            )}
        </div>
    )
}

export const Button = ({ children, disabled, type, onClick, className }:
                PropsWithChildren<ButtonProps>) => {
    return <button
        type={type || 'button'}
        onClick={onClick}
        disabled={disabled}
        className={clsx(
            "inline-flex w-full justify-center rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:bg-indigo-500 dark:shadow-none dark:hover:bg-indigo-400 dark:focus-visible:outline-indigo-500 cursor-pointer",
            { "opacity-50 cursor-not-allowed": disabled },
            className
        )}
    >
        {children}
    </button>;
}

export const ButtonAsLink = ({ children, onClick, className }: PropsWithChildren<{ onClick?: MouseEventHandler<HTMLButtonElement>, className?: string }>) => {
    return (
        <button
            type="button"
            onClick={onClick}
            className={clsx(
                "text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300 cursor-pointer",
                className
            )}
        >
            {children}
        </button>
    )
}

export const formHook = createFormHook({
    fieldComponents: {
        TextInput,
        TextArea,
        SelectInput
    },
    formComponents: {
        Button,
    },
    fieldContext,
    formContext
});