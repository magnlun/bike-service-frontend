import {HTMLInputTypeAttribute, PropsWithChildren, useId} from "react";
import {ButtonProps} from "@headlessui/react";
import {createFormHook, createFormHookContexts} from "@tanstack/react-form";
import {ChevronDownIcon} from "@heroicons/react/20/solid";

function classNames(...classes: (string | boolean | undefined | Record<string, boolean | null | undefined>)[]): string {
    return classes
        .filter(Boolean)
        .map((cls) => {
            if (typeof cls === 'object' && cls !== null) {
                return Object.entries(cls)
                    .filter(([, value]) => value)
                    .map(([key]) => key)
                    .join(' ');
            }
            return cls;
        })
        .filter(Boolean)
        .join(' ');
}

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
    return <div>
        <label htmlFor={id} className="block text-sm/6 font-medium text-gray-900 dark:text-white">
            { label }
        </label>
        <div className="mt-2">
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
                className={classNames("block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-indigo-600 sm:text-sm/6 dark:bg-white/5 dark:text-white dark:outline-white/10 dark:placeholder:text-gray-500 dark:focus:outline-indigo-500", {"cursor-not-allowed": disabled})}
            />
        </div>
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
    return <div>
        <label htmlFor={id} className="block text-sm/6 font-medium text-gray-900 dark:text-white">
            { label }
        </label>
        <div className="mt-2">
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
                className={classNames("block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-indigo-600 sm:text-sm/6 dark:bg-white/5 dark:text-white dark:outline-white/10 dark:placeholder:text-gray-500 dark:focus:outline-indigo-500", {"cursor-not-allowed": disabled})}
            />
        </div>
    </div>
}

interface Option {
    value: string;
    label: string;
}

const SelectInput = ({options, label, id}: {options: Option[]} & InputProps) => {
    const field = useFieldContext<string>();
    const value = field.state.value ?? '';
    return (
        <>
            <label htmlFor={id} className="block text-sm/6 font-medium text-gray-900 dark:text-white">
                {label}
            </label>
            <div className="mt-2 grid grid-cols-1">
                <select
                    id={id}
                    name={field.name}
                    value={value}
                    onChange={(e) => {
                        field.handleChange(e.target.value);
                    }}
                    className="col-start-1 row-start-1 w-full appearance-none rounded-md bg-white py-1.5 pr-8 pl-3 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-600 sm:text-sm/6 dark:bg-white/5 dark:text-white dark:outline-white/10 dark:*:bg-gray-800 dark:focus-visible:outline-indigo-500"
                >
                    {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
                <ChevronDownIcon
                    aria-hidden="true"
                    className="pointer-events-none col-start-1 row-start-1 mr-2 size-5 self-center justify-self-end text-gray-500 sm:size-4 dark:text-gray-400"
                />
            </div>
        </>
    )
}

export const Button = ({ children, disabled, type, onClick, className, color }:
                PropsWithChildren<ButtonProps>) => {
    return <button
        type={type || 'button'}
        onClick={onClick}
        disabled={disabled}
        className={classNames(
            "inline-flex w-full justify-center rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:bg-indigo-500 dark:shadow-none dark:hover:bg-indigo-400 dark:focus-visible:outline-indigo-500 cursor-pointer",
            { "opacity-50 cursor-not-allowed": disabled }
        )}
    >
        {children}
    </button>;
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
    formContext,
});