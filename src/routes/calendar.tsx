import {useMemo, useState} from 'react'
import {createFileRoute} from '@tanstack/react-router'
import {useQuery} from '@tanstack/react-query'
import {ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, EllipsisHorizontalIcon,} from '@heroicons/react/20/solid'
import {Button, ButtonAsLink, formHook} from '../components/forms'
import {createAPIClient, type Services} from '@/api'
import {
    Dialog,
    DialogBackdrop,
    DialogPanel,
    DialogTitle,
    Listbox,
    ListboxButton,
    ListboxOption,
    ListboxOptions,
    Menu,
    MenuButton,
    MenuItem,
    MenuItems
} from '@headlessui/react'
import {CheckIcon} from "@heroicons/react/24/solid";
import {LocalDate} from "@js-joda/core";
import {z} from 'zod';
import {clsx} from 'clsx';

type AvailabilityDay = {
    date: string
    status: 'available' | 'few_spaces' | 'full'
    available_slots: number
}

type ServiceSlot = { id: string; name: string; time: string; datetime: string; slots: number };

// Zod schemas for form validation
const guestServiceSchema = z.object({
    email: z.email('Ogiltig e-postadress').min(1, 'E-post krävs'),
    name: z.string().min(1, 'Namn krävs'),
    phone: z.string().min(1, 'Telefonnummer krävs'),
    bike_type: z.string().min(1, 'Cykeltyp krävs'),
    bike_brand: z.string(),
    bike_model: z.string(),
    bike_color: z.string(),
    bike_notes: z.string(),
    service_request: z.string().min(1, 'Servicebeskrivning krävs'),
    scheduled_time: z.string().min(1, 'Tid krävs'),
});

const loginSchema = z.object({
    username: z.string().min(1, 'Användarnamn krävs'),
    password: z.string().min(1, 'Lösenord krävs'),
});

const bookingSchema = z.object({
    bike_id: z.string().min(1, 'Välj en cykel'),
    service_request: z.string().min(1, 'Servicebeskrivning krävs'),
    scheduled_time: z.string().min(1, 'Tid krävs'),
});

const registrationSchema = z.object({
    password: z.string().min(1, 'Lösenord krävs'),
    password_confirm: z.string().min(1, 'Bekräfta lösenordet'),
    name: z.string(),
    phone: z.string().min(1, 'Telefonnummer krävs'),
}).refine((data) => data.password === data.password_confirm, {
    message: 'Lösenorden matchar inte',
    path: ['password_confirm'],
});

function generateCalendarDays(year: number, month: number, availabilityData: AvailabilityDay[]) {
    const today = LocalDate.now()
    const firstDayOfMonth = LocalDate.of(year, month + 1, 1)
    // Convert js-joda dayOfWeek (Monday=1, Sunday=7) to calendar format (Sunday=0, Saturday=6)
    // Sunday (7) % 7 = 0, Monday (1) % 7 = 1, etc.
    const firstDay = firstDayOfMonth.dayOfWeek().value() % 7
    const daysInMonth = firstDayOfMonth.lengthOfMonth()

    const days: Array<{
        date: LocalDate
        isCurrentMonth: boolean
        isToday: boolean
        events: Array<ServiceSlot>
    }> = []

    // Add days from previous month
    const prevMonth = firstDayOfMonth.minusMonths(1)
    const daysInPrevMonth = prevMonth.lengthOfMonth()

    for (let i = firstDay - 1; i >= 0; i--) {
        const date = prevMonth.withDayOfMonth(daysInPrevMonth - i)
        days.push({
            date,
            isCurrentMonth: false,
            isToday: date.equals(today),
            events: [],
        })
    }

    // Add days from current month
    for (let day = 1; day <= daysInMonth; day++) {
        const date = LocalDate.of(year, month + 1, day)
        const dateStr = date.toString()
        const availability = availabilityData.find((a) => a.date === dateStr)

        const events: Array<ServiceSlot> = []

        if (availability) {
            if (availability.status === 'available' && availability.available_slots > 0) {
                events.push({
                    id: `available-${ dateStr }`,
                    name: `${ availability.available_slots } tider tillgängliga`,
                    time: 'Hela dagen',
                    datetime: `${ dateStr }T00:00`,
                    slots: availability.available_slots,
                })
            } else if (availability.status === 'few_spaces') {
                events.push({
                    id: `few-${ dateStr }`,
                    name: `Bara ${ availability.available_slots } tider kvar`,
                    time: 'Begränsat',
                    datetime: `${ dateStr }T00:00`,
                    slots: availability.available_slots,
                })
            } else if (availability.status === 'full') {
                events.push({
                    id: `full-${ dateStr }`,
                    name: 'Helt bokad',
                    time: 'Fullt',
                    datetime: `${ dateStr }T00:00`,
                    slots: availability.available_slots,
                })
            }
        }

        days.push({
            date,
            isCurrentMonth: true,
            isToday: date.equals(today),
            events,
        })
    }

    // Add days from next month to fill the grid (6 rows × 7 days = 42 days)
    const totalDays = days.length
    const remainingDays = 42 - totalDays
    const nextMonth = firstDayOfMonth.plusMonths(1)

    for (let day = 1; day <= remainingDays; day++) {
        const date = nextMonth.withDayOfMonth(day)
        days.push({
            date,
            isCurrentMonth: false,
            isToday: date.equals(today),
            events: [],
        })
    }

    return days
}

const monthNames = [
    'Januari',
    'Februari',
    'Mars',
    'April',
    'Maj',
    'Juni',
    'Juli',
    'Augusti',
    'September',
    'Oktober',
    'November',
    'December',
]

export const Route = createFileRoute('/calendar')({
    component: CalendarView,
})

function CalendarView() {
    const today = LocalDate.now()
    const [currentMonth, setCurrentMonth] = useState(today.monthValue() - 1)
    const [currentYear, setCurrentYear] = useState(today.year())
    const shopId = 1 // You can make this dynamic later

    const { data: availabilityData = [], isLoading } = useQuery<AvailabilityDay[]>({
        queryKey: ['shop-availability', shopId],
        queryFn: async () => {
            const response = await fetch(`http://localhost:8000/api/public/shops/${ shopId }/availability/`)
            if (!response.ok) {
                throw new Error('Kunde inte hämta tillgänglighet')
            }
            return response.json()
        },
    })

    const calendarDays = useMemo(
        () => generateCalendarDays(currentYear, currentMonth, availabilityData),
        [currentYear, currentMonth, availabilityData]
    )

    const goToPreviousMonth = () => {
        if (currentMonth === 0) {
            setCurrentMonth(11)
            setCurrentYear(currentYear - 1)
        } else {
            setCurrentMonth(currentMonth - 1)
        }
    }

    const goToNextMonth = () => {
        if (currentMonth === 11) {
            setCurrentMonth(0)
            setCurrentYear(currentYear + 1)
        } else {
            setCurrentMonth(currentMonth + 1)
        }
    }

    const goToToday = () => {
        setCurrentMonth(today.monthValue() - 1)
        setCurrentYear(today.year())
    }

    const [selectedBookingDate, setSelectedBookingDate] = useState<LocalDate>();

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-lg text-gray-600 dark:text-gray-400">Laddar tillgänglighet...</div>
            </div>
        )
    }

    return (
        <div className="lg:flex lg:h-full lg:flex-col">
            <header
                className="flex items-center justify-between border-b border-gray-200 px-6 py-4 lg:flex-none dark:border-white/10 dark:bg-gray-800/50">
                <h1 className="text-base font-semibold text-gray-900 dark:text-white">
                    <time dateTime={ `${ currentYear }-${ String(currentMonth + 1).padStart(2, '0') }` }>
                        { monthNames[currentMonth] } { currentYear }
                    </time>
                </h1>
                <div className="flex items-center">
                    <div
                        className="relative flex items-center rounded-md bg-white shadow-xs outline -outline-offset-1 outline-gray-300 md:items-stretch dark:bg-white/10 dark:shadow-none dark:outline-white/5">
                        <button
                            type="button"
                            onClick={ goToPreviousMonth }
                            className="flex h-9 w-12 items-center justify-center rounded-l-md pr-1 text-gray-400 dark:text-white hover:text-gray-500 focus:relative md:w-9 md:pr-0 md:hover:bg-gray-50 dark:hover:text-white dark:md:hover:bg-white/10  cursor-pointer"
                        >
                            <span className="sr-only">Föregående månad</span>
                            <ChevronLeftIcon aria-hidden="true" className="size-5"/>
                        </button>
                        <button
                            type="button"
                            onClick={ goToToday }
                            className="hidden px-3.5 text-sm font-semibold text-gray-900 hover:bg-gray-50 focus:relative md:block dark:text-white dark:hover:bg-white/10 cursor-pointer"
                        >
                            Idag
                        </button>
                        <span className="relative -mx-px h-5 w-px bg-gray-300 md:hidden dark:bg-white/10"/>
                        <button
                            type="button"
                            onClick={ goToNextMonth }
                            className="flex h-9 w-12 items-center justify-center rounded-r-md pl-1 text-gray-400 dark:text-white hover:text-gray-500 focus:relative md:w-9 md:pl-0 md:hover:bg-gray-50 dark:hover:text-white dark:md:hover:bg-white/10  cursor-pointer"
                        >
                            <span className="sr-only">Nästa månad</span>
                            <ChevronRightIcon aria-hidden="true" className="size-5"/>
                        </button>
                    </div>
                    <Menu as="div" className="relative ml-6 md:hidden">
                        <MenuButton
                            className="-mx-2 flex items-center rounded-full border border-transparent p-2 text-gray-400 hover:text-gray-500 dark:text-gray-400 dark:hover:text-white">
                            <span className="sr-only">Öppna meny</span>
                            <EllipsisHorizontalIcon aria-hidden="true" className="size-5"/>
                        </MenuButton>

                        <MenuItems
                            transition
                            className="absolute right-0 z-10 mt-3 w-36 origin-top-right divide-y divide-gray-100 overflow-hidden rounded-md bg-white shadow-lg outline-1 outline-black/5 transition data-closed:scale-95 data-closed:transform data-closed:opacity-0 data-enter:duration-100 data-enter:ease-out data-leave:duration-75 data-leave:ease-in dark:divide-white/10 dark:bg-gray-800 dark:-outline-offset-1 dark:outline-white/10"
                        >
                            <div className="py-1">
                                <MenuItem>
                                    <button
                                        onClick={ goToToday }
                                        className="block w-full px-4 py-2 text-left text-sm text-gray-700 data-focus:bg-gray-100 data-focus:text-gray-900 data-focus:outline-hidden dark:text-gray-300 dark:data-focus:bg-white/5 dark:data-focus:text-white"
                                    >
                                        Gå till idag
                                    </button>
                                </MenuItem>
                            </div>
                        </MenuItems>
                    </Menu>
                </div>
            </header>
            <div
                className="shadow-sm ring-1 ring-black/5 lg:flex lg:flex-auto lg:flex-col dark:shadow-none dark:ring-white/5">
                <div
                    className="grid grid-cols-7 gap-px border-b border-gray-300 bg-gray-200 text-center text-xs/6 font-semibold text-gray-700 lg:flex-none dark:border-white/5 dark:bg-white/15 dark:text-gray-300">
                    <div className="flex justify-center bg-white py-2 dark:bg-gray-900">
                        <span>M</span>
                        <span className="sr-only sm:not-sr-only">ån</span>
                    </div>
                    <div className="flex justify-center bg-white py-2 dark:bg-gray-900">
                        <span>T</span>
                        <span className="sr-only sm:not-sr-only">is</span>
                    </div>
                    <div className="flex justify-center bg-white py-2 dark:bg-gray-900">
                        <span>O</span>
                        <span className="sr-only sm:not-sr-only">ns</span>
                    </div>
                    <div className="flex justify-center bg-white py-2 dark:bg-gray-900">
                        <span>T</span>
                        <span className="sr-only sm:not-sr-only">ors</span>
                    </div>
                    <div className="flex justify-center bg-white py-2 dark:bg-gray-900">
                        <span>F</span>
                        <span className="sr-only sm:not-sr-only">re</span>
                    </div>
                    <div className="flex justify-center bg-white py-2 dark:bg-gray-900">
                        <span>L</span>
                        <span className="sr-only sm:not-sr-only">ör</span>
                    </div>
                    <div className="flex justify-center bg-white py-2 dark:bg-gray-900">
                        <span>S</span>
                        <span className="sr-only sm:not-sr-only">ön</span>
                    </div>
                </div>
                <div
                    className="flex bg-gray-200 text-xs/6 text-gray-700 lg:flex-auto dark:bg-white/10 dark:text-gray-300">
                    <div className="hidden w-full lg:grid lg:grid-cols-7 lg:grid-rows-6 lg:gap-px">
                        { calendarDays.map((day) => {
                            const dateStr = day.date.toString()
                            const hasAnyFreeSpots = !!day.events
                                .filter((event) => event.slots > 0)
                                .length;
                            return (
                                <div
                                    key={ dateStr }
                                    data-is-today={ day.isToday ? '' : undefined }
                                    data-is-current-month={ day.isCurrentMonth ? '' : undefined }
                                    data-can-book={ day.date.compareTo(today) >= 0 && hasAnyFreeSpots ? '' : undefined }
                                    onClick={ () => setSelectedBookingDate(day.date) }
                                    className="group relative bg-gray-50 px-3 py-2 text-gray-500 data-is-current-month:bg-white dark:bg-gray-900 dark:text-gray-400 dark:not-data-is-current-month:before:pointer-events-none dark:not-data-is-current-month:before:absolute dark:not-data-is-current-month:before:inset-0 dark:not-data-is-current-month:before:bg-gray-800/50 dark:data-is-current-month:bg-gray-900 cursor-not-allowed data-can-book:cursor-pointer"
                                >
                                    <time
                                        dateTime={ dateStr }
                                        className="relative group-not-data-is-current-month:opacity-75 in-data-is-today:flex in-data-is-today:size-6 in-data-is-today:items-center in-data-is-today:justify-center in-data-is-today:rounded-full in-data-is-today:bg-indigo-600 in-data-is-today:font-semibold in-data-is-today:text-white dark:in-data-is-today:bg-indigo-500"
                                    >
                                        { day.date.dayOfMonth() }
                                    </time>
                                    { day.events.length > 0 ? (
                                        <ol className="mt-2">
                                            { day.events.slice(0, 2).map((event) => (
                                                <li key={ event.id }>
                                                    <div className="group flex">
                                                        <p
                                                            className={ `flex-auto truncate font-medium group-hover:text-indigo-600 dark:group-hover:text-indigo-400 ${
                                                                event.id.includes('full')
                                                                    ? 'text-red-600 dark:text-red-400'
                                                                    : event.id.includes('few')
                                                                        ? 'text-yellow-600 dark:text-yellow-400'
                                                                        : 'text-gray-900 dark:text-white'
                                                            }` }
                                                        >
                                                            { event.name }
                                                        </p>
                                                        <time
                                                            dateTime={ event.datetime }
                                                            className="ml-3 hidden flex-none text-gray-500 group-hover:text-indigo-600 xl:block dark:text-gray-400 dark:group-hover:text-indigo-400"
                                                        >
                                                            { event.time }
                                                        </time>
                                                    </div>
                                                </li>
                                            )) }
                                            { day.events.length > 2 ? (
                                                <li className="text-gray-500 dark:text-gray-400">+ { day.events.length - 2 } fler</li>
                                            ) : null }
                                        </ol>
                                    ) : null }
                                </div>
                            )
                        }) }
                    </div>
                    <div className="isolate grid w-full grid-cols-7 grid-rows-6 gap-px lg:hidden">
                        { calendarDays.map((day) => {
                            const dateStr = day.date.toString()
                            return (
                                <div
                                    key={ dateStr }
                                    data-is-today={ day.isToday ? '' : undefined }
                                    data-is-current-month={ day.isCurrentMonth ? '' : undefined }
                                    className="group relative flex h-14 flex-col px-3 py-2 not-data-is-current-month:bg-gray-50 not-data-is-current-month:text-gray-500 hover:bg-gray-100 focus:z-10 data-is-current-month:bg-white data-is-current-month:text-gray-900 data-is-current-month:hover:bg-gray-100 data-is-today:font-semibold not-data-is-current-month:data-is-today:text-indigo-600 dark:not-data-is-current-month:bg-gray-900 dark:not-data-is-current-month:text-gray-400 dark:not-data-is-current-month:before:pointer-events-none dark:not-data-is-current-month:before:absolute dark:not-data-is-current-month:before:inset-0 dark:not-data-is-current-month:before:bg-gray-800/50 dark:hover:bg-gray-900/50 dark:data-is-current-month:bg-gray-900 dark:data-is-current-month:text-white dark:data-is-current-month:hover:bg-gray-900/50 dark:not-data-is-current-month:data-is-today:text-indigo-400"
                                >
                                    <time
                                        dateTime={ dateStr }
                                        className="ml-auto group-not-data-is-current-month:opacity-75 in-data-is-today:flex in-data-is-today:size-6 in-data-is-today:items-center in-data-is-today:justify-center in-data-is-today:rounded-full in-data-is-today:bg-indigo-600 in-data-is-today:text-white dark:in-data-is-today:bg-indigo-500"
                                    >
                                        { day.date.dayOfMonth() }
                                    </time>
                                    <span className="sr-only">{ day.events.length } händelser</span>
                                    { day.events.length > 0 ? (
                                        <span className="-mx-0.5 mt-auto flex flex-wrap-reverse">
                    { day.events.map((event) => (
                        <span
                            key={ event.id }
                            className={ `mx-0.5 mb-1 size-1.5 rounded-full ${
                                event.id.includes('full')
                                    ? 'bg-red-400 dark:bg-red-500'
                                    : event.id.includes('few')
                                        ? 'bg-yellow-400 dark:bg-yellow-500'
                                        : 'bg-gray-400 dark:bg-gray-500'
                            }` }
                        />
                    )) }
                  </span>
                                    ) : null }
                                </div>
                            )
                        }) }
                    </div>
                </div>
            </div>
            <BookServiceDialog setOpen={ () => setSelectedBookingDate(undefined) } date={ selectedBookingDate }/>
        </div>

    )
}

const BookServiceDialog = ({ setOpen, date }: { setOpen: (open: boolean) => any, date: LocalDate | undefined }) => {
    const [selectedTab, setSelectedTab] = useState<'guest' | 'recurring'>('guest')
    const [success, setSuccess] = useState(false)
    const [guestEmail, setGuestEmail] = useState<string | null>(null)
    const [guestName, setGuestName] = useState<string | null>(null)
    const [guestPhone, setGuestPhone] = useState<string | null>(null)
    const [showRegistration, setShowRegistration] = useState(false)

    const tabs = [
        {
            name: 'Ny användare / Gäst',
            id: 'guest' as const,
            current: selectedTab === 'guest',
            component: <GuestServiceForm date={ date as LocalDate } onSuccess={ (email, name, phone) => {
                setGuestEmail(email)
                setGuestName(name)
                setGuestPhone(phone)
                setSuccess(true)
            } }/>
        },
        {
            name: 'Återkommande användare',
            id: 'recurring' as const,
            current: selectedTab === 'recurring',
            component: <RegisteredServiceForm date={ date as LocalDate } onSuccess={ () => {
                setGuestEmail(null)
                setSuccess(true)
            } }/>
        },
    ]

    const handleClose = () => {
        setSuccess(false)
        setGuestEmail(null)
        setGuestName(null)
        setGuestPhone(null)
        setShowRegistration(false)
        setOpen(false)
    }


    return <Dialog open={ !!date } onClose={ setOpen } className="relative z-10">
        <DialogBackdrop
            transition
            className="fixed inset-0 bg-gray-500/75 transition-opacity data-closed:opacity-0 data-enter:duration-300 data-enter:ease-out data-leave:duration-200 data-leave:ease-in dark:bg-gray-900/50"
        />

        <div className="fixed inset-0 z-10 w-screen overflow-y-auto">
            <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
                <DialogPanel
                    transition
                    className="relative transform overflow-hidden rounded-lg bg-white px-4 pt-5 pb-4 text-left shadow-xl transition-all data-closed:translate-y-4 data-closed:opacity-0 data-enter:duration-300 data-enter:ease-out data-leave:duration-200 data-leave:ease-in sm:my-8 sm:w-full sm:max-w-sm sm:p-6 data-closed:sm:translate-y-0 data-closed:sm:scale-95 dark:bg-gray-800 dark:outline dark:-outline-offset-1 dark:outline-white/10"
                >
                    <div>
                        { success ? (
                            <>
                                <div
                                    className="mx-auto flex size-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-500/10">
                                    <CheckIcon aria-hidden="true"
                                               className="size-6 text-green-600 dark:text-green-400"/>
                                </div>
                                <div className="mt-3 text-center sm:mt-5">
                                    <DialogTitle as="h3"
                                                 className="text-base font-semibold text-gray-900 dark:text-white">
                                        Service bokad!
                                    </DialogTitle>
                                    <div className="mt-2">
                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                            Din service har bokats för { date?.toString() }. Du kommer att få en
                                            bekräftelse via e-post.
                                        </p>
                                    </div>
                                    { guestEmail && !showRegistration && (
                                        <div className="mt-4">
                                            <ButtonAsLink
                                                onClick={ (e) => {
                                                    e.preventDefault()
                                                    e.stopPropagation()
                                                    setTimeout(() => setShowRegistration(true), 0)
                                                } }
                                            >
                                                Skapa ett konto för att enkelt boka framtida servicar
                                            </ButtonAsLink>
                                        </div>
                                    ) }
                                    { guestEmail && showRegistration && (
                                        <GuestRegistrationForm
                                            email={ guestEmail }
                                            name={ guestName }
                                            phone={ guestPhone }
                                            onSuccess={ () => {
                                                setShowRegistration(false)
                                                setGuestEmail(null)
                                                setGuestName(null)
                                                setGuestPhone(null)
                                            } }
                                        />
                                    ) }
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="mb-4">
                                    <div className="sm:hidden">
                                        <Listbox value={ selectedTab } onChange={ setSelectedTab } as="div"
                                                 className="relative">
                                            <ListboxButton
                                                className="relative w-full appearance-none rounded-md bg-white py-2 pr-10 pl-3 text-left text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 focus:outline-2 focus:-outline-offset-2 focus:outline-indigo-600 dark:bg-white/5 dark:text-gray-100 dark:outline-white/10 dark:focus:outline-indigo-500">
                                                <span
                                                    className="block truncate">{ tabs.find(tab => tab.id === selectedTab)?.name }</span>
                                                <span
                                                    className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
                                                    <ChevronDownIcon
                                                        aria-hidden="true"
                                                        className="size-5 fill-gray-500 dark:fill-gray-400"
                                                    />
                                                </span>
                                            </ListboxButton>
                                            <ListboxOptions
                                                transition
                                                anchor="bottom"
                                                className="z-10 mt-1 max-h-60 w-full overflow-auto rounded-md bg-white py-1 text-base shadow-lg outline-1 outline-black/5 ring-1 ring-black/5 transition data-closed:scale-95 data-closed:transform data-closed:opacity-0 data-enter:duration-100 data-enter:ease-out data-leave:duration-75 data-leave:ease-in dark:bg-gray-800 dark:-outline-offset-1 dark:outline-white/10 dark:ring-white/10"
                                            >
                                                { tabs.map((tab) => (
                                                    <ListboxOption
                                                        key={ tab.id }
                                                        value={ tab.id }
                                                        className="relative cursor-pointer select-none py-2 pl-3 pr-9 text-gray-900 data-focus:bg-indigo-600 data-focus:text-white data-focus:outline-hidden dark:text-gray-100 dark:data-focus:bg-indigo-500"
                                                    >
                                                        <span
                                                            className="block truncate font-normal data-selected:font-semibold">
                                                            { tab.name }
                                                        </span>
                                                    </ListboxOption>
                                                )) }
                                            </ListboxOptions>
                                        </Listbox>
                                    </div>
                                    <div className="hidden sm:block">
                                        <div className="border-b border-gray-200 dark:border-white/10">
                                            <nav aria-label="Flikar" className="-mb-px flex space-x-8">
                                                { tabs.map((tab) => (
                                                    <button
                                                        key={ tab.id }
                                                        type="button"
                                                        onClick={ () => setSelectedTab(tab.id) }
                                                        aria-current={ tab.current ? 'page' : undefined }
                                                        className={ clsx(
                                                            tab.current
                                                                ? 'border-indigo-500 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                                                                : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:border-white/20 dark:hover:text-gray-200',
                                                            'border-b-2 px-1 py-4 text-sm font-medium whitespace-nowrap cursor-pointer',
                                                        ) }
                                                    >
                                                        { tab.name }
                                                    </button>
                                                )) }
                                            </nav>
                                        </div>
                                    </div>
                                </div>

                                <div
                                    className="mx-auto flex size-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-500/10">
                                    <CheckIcon aria-hidden="true"
                                               className="size-6 text-green-600 dark:text-green-400"/>
                                </div>
                                <div className="mt-3 text-center sm:mt-5">
                                    <DialogTitle as="h3"
                                                 className="text-base font-semibold text-gray-900 dark:text-white">
                                        Boka en service { date?.toString() }
                                    </DialogTitle>
                                    {
                                        tabs.filter((tab) => tab.current).at(0)?.component
                                    }
                                </div>
                            </>
                        ) }
                    </div>
                    { success && (
                        <div className="mt-5 sm:mt-6">
                            <Button
                                type="button"
                                onClick={ handleClose }
                                className="inline-flex w-full justify-center rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:bg-indigo-500 dark:shadow-none dark:hover:bg-indigo-400 dark:focus-visible:outline-indigo-500"
                            >
                                Stäng
                            </Button>
                        </div>
                    ) }
                </DialogPanel>
            </div>
        </div>
    </Dialog>
}

const GuestServiceForm = ({ date, onSuccess }: { date: LocalDate, onSuccess: (email: string, name: string, phone: string) => void }) => {
    const api: Services = createAPIClient()

    const { mutateAsync: createService, isPending } = api.public.publicServicesCreate.useMutation()

    const form = formHook.useAppForm({
        defaultValues: {
            email: '',
            name: '',
            phone: '',
            bike_type: '',
            bike_brand: '',
            bike_model: '',
            bike_color: '',
            bike_notes: '',
            service_request: '',
            scheduled_time: '',
        },
        validators: {
            onBlur: guestServiceSchema,
        },
        onSubmit: async ({ value }) => {

            try {
                await createService({
                    body: {
                        shop: 1, // TODO: Make this dynamic
                        bike: {
                            type: value.bike_type,
                            brand: value.bike_brand || undefined,
                            model: value.bike_model || undefined,
                            color: value.bike_color || undefined,
                            notes: value.bike_notes || undefined,
                        },
                        service_request: value.service_request,
                        scheduled_date: date.toString(),
                        scheduled_time: value.scheduled_time,
                        guest_name: value.name,
                        guest_phone: value.phone,
                        guest_email: value.email,
                    },
                })
                onSuccess(value.email, value.name, value.phone)
            } catch (error) {
                console.error('Failed to create service:', error)
                // TODO: Show error message to user
            }
        },
    })

    return (
        <form
            onSubmit={ (e) => {
                e.preventDefault();
                return form.handleSubmit();
            } }>
            <div className="mt-4 space-y-4">
                <form.AppField
                    name="email"
                >
                    { (field) => (
                        <field.TextInput
                            label="E-post"
                            placeholder="du@example.com"
                            type="email"
                        />
                    ) }
                </form.AppField>

                <form.AppField
                    name="name"
                >
                    { (field) => (
                        <field.TextInput
                            label="Namn"
                            placeholder="Ditt namn"
                            type="text"
                        />
                    ) }
                </form.AppField>

                <form.AppField
                    name="phone"
                >
                    { (field) => (
                        <field.TextInput
                            label="Telefonnummer"
                            placeholder="070-123 45 67"
                            type="tel"
                        />
                    ) }
                </form.AppField>

                <form.AppField
                    name="bike_type"
                >
                    { (field) => (
                        <field.TextInput
                            label="Cykeltyp"
                            placeholder="t.ex. Mountainbike, Racer, etc."
                            type="text"
                        />
                    ) }
                </form.AppField>

                <form.AppField
                    name="bike_brand"
                >
                    { (field) => (
                        <field.TextInput
                            label="Märke"
                            placeholder="t.ex. Trek, Specialized, etc."
                            type="text"
                        />
                    ) }
                </form.AppField>

                <form.AppField
                    name="bike_model"
                >
                    { (field) => (
                        <field.TextInput
                            label="Modell"
                            placeholder="t.ex. Domane SL 5"
                            type="text"
                        />
                    ) }
                </form.AppField>

                <form.AppField
                    name="bike_color"
                >
                    { (field) => (
                        <field.TextInput
                            label="Färg"
                            placeholder="t.ex. Svart, Röd, etc."
                            type="text"
                        />
                    ) }
                </form.AppField>

                <form.AppField
                    name="bike_notes"
                >
                    { (field) => (
                        <field.TextInput
                            label="Anteckningar"
                            placeholder="Övriga anteckningar om cykeln"
                            type="text"
                        />
                    ) }
                </form.AppField>

                <form.AppField
                    name="service_request"
                >
                    { (field) => (
                        <field.TextArea
                            label="Servicebeskrivning"
                            placeholder="Beskriv vad som behöver göras"
                        />
                    ) }
                </form.AppField>

                <form.AppField
                    name="scheduled_time"
                >
                    { (field) => (
                        <field.TextInput
                            label="Tid"
                            placeholder="t.ex. 10:00"
                            type="time"
                        />
                    ) }
                </form.AppField>

                <div className="mt-6">

                    <form.Subscribe
                        selector={ (state) => [state.canSubmit, state.isSubmitting] }
                        children={ ([canSubmit, isSubmitting]) => (
                            <form.Button type="submit" disabled={ !canSubmit }>
                                { isSubmitting || isPending ? 'Bokar...' : 'Boka' }
                            </form.Button>
                        ) }
                    />
                </div>
            </div>
        </form>
    )
}

const RegisteredServiceForm = ({ date, onSuccess }: { date: LocalDate, onSuccess: () => void }) => {
    const api: Services = createAPIClient()

    // Fetch user's bikes to check authentication status
    const { data: bikesData, error: bikesError, refetch: refetchBikes } = api.public.publicBikesList.useQuery()

    // Check if authenticated - if we have data or if error is not 401/403
    const isAuthenticated = bikesData !== undefined && bikesError === null

    // Login mutation
    const { mutateAsync: login } = api.public.publicLoginCreate.useMutation()

    // Login form
    const loginForm = formHook.useAppForm({
        defaultValues: {
            username: '',
            password: '',
        },
        validators: {
            onBlur: loginSchema,
        },
        onSubmit: async ({ value }) => {
            try {
                await login({
                    body: {
                        username: value.username,
                        password: value.password,
                    },
                })
                // After successful login, refetch bikes
                await refetchBikes()
            } catch (error) {
                console.error('Login failed:', error)
                // TODO: Show error message to user
            }
        },
    })

    // Service booking mutation
    const { mutateAsync: createService } = api.public.publicServicesCreate.useMutation()

    // Service booking form
    const bookingForm = formHook.useAppForm({
        defaultValues: {
            bike_id: '',
            service_request: '',
            scheduled_time: '',
        },
        validators: {
            onBlur: bookingSchema,
        },
        onSubmit: async ({ value }) => {
            if (!date) return

            try {
                await createService({
                    body: {
                        shop: 1, // TODO: Make this dynamic
                        bike: {
                            id: parseInt(value.bike_id),
                        },
                        service_request: value.service_request,
                        scheduled_date: date.toString(),
                        scheduled_time: value.scheduled_time,
                    },
                })
                onSuccess()
            } catch (error) {
                console.error('Failed to create service:', error)
                // TODO: Show error message to user
            }
        },
    })

    // If not authenticated, show login form
    if (!isAuthenticated) {
        return (
            <form
                onSubmit={ (e) => {
                    e.preventDefault();
                    return loginForm.handleSubmit();
                } }
            >
                <div className="mt-4 space-y-4">
                    <loginForm.AppField
                        name="username"
                    >
                        { (field) => (
                            <field.TextInput
                                label="Användarnamn"
                                placeholder="Ditt användarnamn"
                                type="text"
                            />
                        ) }
                    </loginForm.AppField>

                    <loginForm.AppField
                        name="password"
                    >
                        { (field) => (
                            <field.TextInput
                                label="Lösenord"
                                placeholder="Ditt lösenord"
                                type="password"
                            />
                        ) }
                    </loginForm.AppField>

                    <div className="mt-6">
                        <loginForm.Subscribe
                            selector={ (state) => [state.canSubmit, state.isSubmitting] }
                            children={ ([canSubmit, isSubmitting]) => (
                                <loginForm.Button type="submit" disabled={ !canSubmit }>
                                    { isSubmitting ? 'Loggar in...' : 'Logga in' }
                                </loginForm.Button>
                            ) }
                        />
                    </div>
                </div>
            </form>
        )
    }

    // If authenticated, show bike selection and booking form
    const bikes = bikesData?.results || []
    const bikeOptions = bikes.map((bike) => ({
        value: String(bike.id),
        label: `${ bike.bike_type }${ bike.brand ? ` - ${ bike.brand }` : '' }${ bike.model ? ` ${ bike.model }` : '' }`,
    }))

    return (
        <form
            onSubmit={ (e) => {
                e.preventDefault();
                return bookingForm.handleSubmit();
            } }
        >
            <div className="mt-4 space-y-4">
                <bookingForm.AppField
                    name="bike_id"
                >
                    { (field) => (
                        <field.SelectInput
                            label="Välj cykel"
                            options={ bikeOptions }
                        />
                    ) }
                </bookingForm.AppField>

                <bookingForm.AppField
                    name="service_request"
                >
                    { (field) => (
                        <field.TextArea
                            label="Servicebeskrivning"
                            placeholder="Beskriv vad som behöver göras"
                        />
                    ) }
                </bookingForm.AppField>

                <bookingForm.AppField
                    name="scheduled_time"
                >
                    { (field) => (
                        <field.TextInput
                            label="Tid"
                            placeholder="t.ex. 10:00"
                            type="time"
                        />
                    ) }
                </bookingForm.AppField>

                <div className="mt-6">
                    <bookingForm.Subscribe
                        selector={ (state) => [state.canSubmit, state.isSubmitting] }
                        children={ ([canSubmit, isSubmitting]) => (
                            <bookingForm.Button type="submit" disabled={ !canSubmit }>
                                { isSubmitting ? 'Bokar...' : 'Boka' }
                            </bookingForm.Button>
                        ) }
                    />
                </div>
            </div>
        </form>
    )
}

const GuestRegistrationForm = ({ email, name, phone, onSuccess }: { email: string, name: string | null, phone: string | null, onSuccess: () => void }) => {
    const api: Services = createAPIClient()

    const { mutateAsync: register } = api.public.publicRegisterCreate.useMutation()

    const form = formHook.useAppForm({
        defaultValues: {
            password: '',
            password_confirm: '',
            name: name || '',
            phone: phone || '',
        },
        validators: {
            onBlur: registrationSchema,
        },
        onSubmit: async ({ value }) => {
            try {
                await register({
                    body: {
                        email: email,
                        password: value.password,
                        password_confirm: value.password_confirm,
                        name: value.name || undefined,
                        phone: value.phone || undefined,
                    },
                })
                onSuccess()
            } catch (error) {
                console.error('Registration failed:', error)
                // TODO: Show error message to user
            }
        },
    })

    return (
        <div className="mt-4 border-t border-gray-200 pt-4 dark:border-white/10">
            <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                Skapa konto
            </h4>
            <form
                onSubmit={ (e) => {
                    e.preventDefault();
                    return form.handleSubmit();
                } }
            >
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm/6 font-medium text-gray-900 dark:text-white">
                            E-post
                        </label>
                        <div className="mt-2">
                            <input
                                type="email"
                                value={ email }
                                disabled
                                className="block w-full rounded-md bg-gray-50 px-3 py-1.5 text-base text-gray-500 outline-1 -outline-offset-1 outline-gray-300 sm:text-sm/6 dark:bg-white/5 dark:text-gray-400 dark:outline-white/10 cursor-not-allowed"
                            />
                        </div>
                    </div>

                    <form.AppField
                        name="name"
                    >
                        { (field) => (
                            <field.TextInput
                                label="Namn"
                                placeholder="Ditt namn"
                                type="text"
                            />
                        ) }
                    </form.AppField>

                    <form.AppField
                        name="phone"
                    >
                        { (field) => (
                            <field.TextInput
                                label="Telefonnummer"
                                placeholder="070-123 45 67"
                                type="tel"
                            />
                        ) }
                    </form.AppField>

                    <form.AppField
                        name="password"
                    >
                        { (field) => (
                            <field.TextInput
                                label="Lösenord"
                                placeholder="Välj ett lösenord"
                                type="password"
                            />
                        ) }
                    </form.AppField>

                    <form.AppField
                        name="password_confirm"
                    >
                        { (field) => (
                            <field.TextInput
                                label="Bekräfta lösenord"
                                placeholder="Upprepa lösenordet"
                                type="password"
                            />
                        ) }
                    </form.AppField>

                    <div className="mt-4">
                        <form.Subscribe
                            selector={ (state) => [state.canSubmit, state.isSubmitting] }
                            children={ ([canSubmit, isSubmitting]) => (
                                <form.Button type="submit" disabled={ !canSubmit }>
                                    { isSubmitting ? 'Skapar konto...' : 'Skapa konto' }
                                </form.Button>
                            ) }
                        />
                    </div>
                </div>
            </form>
        </div>
    )
}

