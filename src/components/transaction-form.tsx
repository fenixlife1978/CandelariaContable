'use client';

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { format, getDaysInMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { PlusCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { Transaction } from '@/lib/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useWatch } from 'react-hook-form';
import React, { useState } from 'react';

const transactionCategories = [
  "Fiscalía",
  "Capital Recuperado",
  "Intereses Ganados",
  "Préstamos Socios",
  "Prestamos Candelaria",
  "Capital Inicial",
  "Compra de Divisas",
  "Gastos de Divisas",
  "Otros Egresos",
  "Reintegro Diario Candelaria",
];

const presetDescriptions = [
  "Ingreso por Fiscalía",
  "Abono o Recuperación de Capital",
  "Intereses Cobrados",
  "Prestamos del Mes / Socios",
  "Prestamos Candelaria",
  "Compra de Divisas",
  "Gastos de Divisas",
  "Reintegro Diario Candelaria",
];


const formSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z.coerce.number().min(0.01, 'El monto debe ser mayor que 0'),
  description: z
    .string()
    .min(2, 'La descripción debe tener al menos 2 caracteres')
    .max(100),
  category: z.string().min(1, "Debes seleccionar una categoría"),
  day: z.coerce.number().int().min(1).max(31),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2023).max(new Date().getFullYear() + 1),
}).refine(data => {
    const daysInMonth = getDaysInMonth(new Date(data.year, data.month - 1));
    return data.day <= daysInMonth;
}, {
    message: "El día no es válido para el mes seleccionado",
    path: ["day"],
});

type TransactionFormProps = {
  onSubmit: (transaction: Omit<Transaction, 'id'>) => Promise<void>;
};

function DaySelector({ control, year, month }: { control: any, year: number, month: number }) {
  const daysInMonth = getDaysInMonth(new Date(year, month - 1));
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
      <FormField
        control={control}
        name="day"
        render={({ field }) => (
          <FormItem>
            <Select onValueChange={(value) => field.onChange(parseInt(value))} value={String(field.value)}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Día" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {days.map((day) => (
                  <SelectItem key={day} value={String(day)}>{day}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormItem>
        )}
      />
  )
}

export function TransactionForm({ onSubmit }: TransactionFormProps) {
  const today = new Date();
  const [isSaving, setIsSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: 'income',
      amount: undefined,
      description: '',
      category: '',
      day: today.getDate(),
      month: today.getMonth() + 1,
      year: today.getFullYear(),
    },
  });

  const watchedYear = useWatch({ control: form.control, name: 'year' });
  const watchedMonth = useWatch({ control: form.control, name: 'month' });

  const handleSubmit = async (values: z.infer<typeof formSchema>) => {
    if (isSaving) return;
    setIsSaving(true);
    setSubmitError(null);
    setSubmitSuccess(false);
    const date = new Date(values.year, values.month - 1, values.day);
    try {
      await onSubmit({
        type: values.type,
        amount: values.amount,
        description: values.description,
        category: values.category,
        date: date
      });
      setSubmitSuccess(true);
      form.reset({
      type: values.type,
      amount: undefined,
      description: '',
      category: '',
      day: today.getDate(),
      month: today.getMonth() + 1,
        year: today.getFullYear(),
      });
    } catch (error) {
      console.error('[CandelariaContable] No se pudo guardar la transacción:', error);
      const code = (error as { code?: string })?.code;
      if (code === 'permission-denied') {
        setSubmitError('Firebase rechazó el movimiento por permisos. Solicita revisar las reglas de Firestore para tu usuario.');
      } else if (code === 'unauthenticated') {
        setSubmitError('Tu sesión no está autenticada. Cierra sesión, vuelve a ingresar e inténtalo nuevamente.');
      } else {
        setSubmitError(error instanceof Error ? `No se pudo guardar: ${error.message}` : 'No se pudo guardar el movimiento. Inténtalo nuevamente.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handlePresetSelect = (value: string) => {
    const currentValue = form.getValues('description');
    form.setValue('description', value, { shouldValidate: true });
  };

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: currentYear - 2023 + 2 }, (_, i) => 2023 + i).reverse();
  const months = Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: format(new Date(2000, i, 1), 'MMMM', { locale: es }) }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">Añadir Transacción</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-6"
          >
            {submitError && <div role="alert" aria-live="assertive" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{submitError}</div>}
            {submitSuccess && <div role="status" aria-live="polite" className="rounded-md border border-green-600/30 bg-green-600/10 p-3 text-sm text-green-700">Movimiento guardado correctamente.</div>}
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>Tipo</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="flex gap-4"
                    >
                      <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="income" />
                        </FormControl>
                        <FormLabel className="font-normal">Ingreso</FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="expense" />
                        </FormControl>
                        <FormLabel className="font-normal">Egreso</FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Monto</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="0.00"
                      {...field}
                      onChange={(e) => field.onChange(e.target.value === '' ? '' : parseFloat(e.target.value))}
                      value={field.value === undefined ? '' : field.value}
                      step="0.01"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className='space-y-2'>
              <FormLabel>Concepto / Descripción</FormLabel>
              <Select onValueChange={handlePresetSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un concepto predeterminado" />
                </SelectTrigger>
                <SelectContent>
                  {presetDescriptions.map(desc => (
                    <SelectItem key={desc} value={desc}>{desc}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input placeholder="o escribe una descripción personalizada" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>


            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Categoría</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona una categoría" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {transactionCategories.map(category => (
                        <SelectItem key={category} value={category}>{category}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormItem>
              <FormLabel>Fecha</FormLabel>
              <div className="grid grid-cols-3 gap-2">
                <DaySelector control={form.control} year={watchedYear} month={watchedMonth} />
                <FormField
                  control={form.control}
                  name="month"
                  render={({ field }) => (
                    <FormItem>
                      <Select onValueChange={(value) => field.onChange(parseInt(value))} value={String(field.value)}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Mes" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {months.map((month) => (
                            <SelectItem key={month.value} value={String(month.value)}>{month.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="year"
                  render={({ field }) => (
                    <FormItem>
                      <Select onValueChange={(value) => field.onChange(parseInt(value))} value={String(field.value)}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Año" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {years.map((year) => (
                            <SelectItem key={year} value={String(year)}>{year}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
              </div>
               <FormMessage>{form.formState.errors.day?.message}</FormMessage>
            </FormItem>
            

            <Button
              type="submit"
              disabled={isSaving}
              className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
            >
              <PlusCircle className="mr-2 h-4 w-4" /> {isSaving ? 'Guardando...' : 'Añadir Transacción'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
