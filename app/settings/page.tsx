 "use client"

import React, { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Trash2, Plus, Save, Loader2, Edit2, X, Check,
  Building2, Users, ShieldCheck, FolderKanban, BookOpen
} from 'lucide-react'
import { useAuth } from '@clerk/nextjs'
import { getOrganizationalParticipants, updateOrganizationalKnowledge } from '@/lib/organizationalKnowledgeRetrieval'
import { useRouter } from 'next/navigation'

interface OrganizationalKnowledge {
  companyName?: string
  participants: Array<{ name: string; role: string; email?: string }>
  policies: Array<{ title: string; description: string }>
  projects: Array<{ name: string; description: string }>
  definitions: Array<{ term: string; meaning: string }>
}

// ─── Inline edit form ────────────────────────────────────────────────────────

interface FieldDef {
  key: string
  label: string
  placeholder?: string
  required?: boolean
}

interface InlineFormProps {
  fields: FieldDef[]
  initialValues?: Record<string, string>
  onSave: (values: Record<string, string>) => void
  onCancel: () => void
}

function InlineForm({ fields, initialValues = {}, onSave, onCancel }: InlineFormProps) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, initialValues[f.key] ?? '']))
  )

  const isValid = fields
    .filter((f) => f.required !== false)
    .every((f) => values[f.key]?.trim())

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {fields.map((f) => (
          <div key={f.key} className={fields.length === 1 ? 'sm:col-span-2' : ''}>
            <Label className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5 block">
              {f.label}
              {f.required !== false && <span className="text-red-400 ml-0.5">*</span>}
            </Label>
            <Input
              autoFocus={fields[0].key === f.key}
              value={values[f.key]}
              placeholder={f.placeholder ?? f.label}
              onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && isValid) onSave(values)
                if (e.key === 'Escape') onCancel()
              }}
              className="text-sm"
            />
          </div>
        ))}
      </div>
      <div className="flex items-center justify-end gap-2 pt-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={onCancel}
          className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
        >
          <X className="w-3.5 h-3.5 mr-1.5" />
          Cancel
        </Button>
        <Button
          size="sm"
          onClick={() => onSave(values)}
          disabled={!isValid}
          className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-700 dark:hover:bg-slate-200"
        >
          <Check className="w-3.5 h-3.5 mr-1.5" />
          Done
        </Button>
      </div>
    </div>
  )
}

// ─── Display row ──────────────────────────────────────────────────────────────

interface DisplayRowProps {
  primary: string
  secondary?: string
  badge?: string
  onEdit: () => void
  onRemove: () => void
}

function DisplayRow({ primary, secondary, badge, onEdit, onRemove }: DisplayRowProps) {
  return (
    <div className="group flex items-start justify-between py-3 px-1">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-slate-900 dark:text-white truncate">
            {primary}
          </span>
          {badge && (
            <Badge variant="secondary" className="text-xs font-normal shrink-0">
              {badge}
            </Badge>
          )}
        </div>
        {secondary && (
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 truncate">{secondary}</p>
        )}
      </div>
      <div className="flex gap-1 ml-3 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <button
          onClick={onEdit}
          className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label="Edit"
        >
          <Edit2 className="w-3.5 h-3.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200" />
        </button>
        <button
          onClick={onRemove}
          className="p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
          aria-label="Delete"
        >
          <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-red-500" />
        </button>
      </div>
    </div>
  )
}

// ─── Generic section ──────────────────────────────────────────────────────────

interface GenericSectionProps<T extends Record<string, string>> {
  icon: React.ReactNode
  title: string
  description: string
  items: T[]
  fields: FieldDef[]
  displayPrimary: (item: T) => string
  displaySecondary?: (item: T) => string
  displayBadge?: (item: T) => string | undefined
  onAdd: (values: T) => void
  onUpdate: (index: number, values: T) => void
  onRemove: (index: number) => void
}

function GenericSection<T extends Record<string, string>>({
  icon,
  title,
  description,
  items,
  fields,
  displayPrimary,
  displaySecondary,
  displayBadge,
  onAdd,
  onUpdate,
  onRemove,
}: GenericSectionProps<T>) {
  // null = no form open; -1 = new item form; ≥0 = editing existing
  const [editingIndex, setEditingIndex] = useState<number | null>(null)

  const hasOpenForm = editingIndex !== null

  const handleAdd = () => {
    if (hasOpenForm) return
    setEditingIndex(-1)
  }

  const handleSave = (values: Record<string, string>) => {
    if (editingIndex === -1) {
      onAdd(values as T)
    } else if (editingIndex !== null && editingIndex >= 0) {
      onUpdate(editingIndex, values as T)
    }
    setEditingIndex(null)
  }

  const handleCancel = () => {
    setEditingIndex(null)
  }

  return (
    <Card className="border-slate-200 dark:border-slate-800 shadow-none">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
              {icon}
            </div>
            <div>
              <CardTitle className="text-base font-semibold text-slate-900 dark:text-white">
                {title}
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">{description}</CardDescription>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleAdd}
            disabled={hasOpenForm}
            className="gap-1.5 text-xs h-8 border-slate-200 dark:border-slate-700 disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {items.length === 0 && editingIndex === null ? (
          <div className="py-8 text-center text-sm text-slate-400 dark:text-slate-600">
            No {title.toLowerCase()} added yet
          </div>
        ) : (
          <div className="space-y-1">
            {items.map((item, index) => (
              <React.Fragment key={index}>
                {index > 0 && <Separator className="my-0" />}
                {editingIndex === index ? (
                  <div className="py-2">
                    <InlineForm
                      fields={fields}
                      initialValues={item}
                      onSave={handleSave}
                      onCancel={handleCancel}
                    />
                  </div>
                ) : (
                  <DisplayRow
                    primary={displayPrimary(item) || <span className="text-slate-400 italic">Untitled</span> as any}
                    secondary={displaySecondary?.(item)}
                    badge={displayBadge?.(item)}
                    onEdit={() => {
                      if (!hasOpenForm) setEditingIndex(index)
                    }}
                    onRemove={() => onRemove(index)}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        )}

        {/* New item form */}
        {editingIndex === -1 && (
          <>
            {items.length > 0 && <Separator className="my-3" />}
            <InlineForm
              fields={fields}
              onSave={handleSave}
              onCancel={handleCancel}
            />
          </>
        )}
      </CardContent>
    </Card>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

const SettingsPage = () => {
  const { userId } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savedOnce, setSavedOnce] = useState(false)
  const router = useRouter()
  const [data, setData] = useState<OrganizationalKnowledge>({
    companyName: '',
    participants: [],
    policies: [],
    projects: [],
    definitions: [],
  })

  const [editingCompany, setEditingCompany] = useState(false)
  const [companyDraft, setCompanyDraft] = useState('')

  useEffect(() => {
    if (!userId) return router.push('/sign-in')
    const fetchData = async () => {
      try {
        const meetingData = await getOrganizationalParticipants(userId)
        const parsed = JSON.parse(meetingData)
        setData(parsed)
        setCompanyDraft(parsed.companyName ?? '')
      } catch (error) {
        console.error('Error fetching organizational knowledge:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [userId])

  const handleSave = async () => {
    if (!userId) return
    setSaving(true)
    try {
      await updateOrganizationalKnowledge(userId, data)
      setSavedOnce(true)
      setTimeout(() => setSavedOnce(false), 2000)
    } catch (error) {
      console.error('Error saving data:', error)
    } finally {
      setSaving(false)
    }
  }

  // Helpers
  function addItem<K extends keyof OrganizationalKnowledge>(
    key: K,
    values: OrganizationalKnowledge[K] extends Array<infer I> ? I : never
  ) {
    setData((d) => ({ ...d, [key]: [...(d[key] as any[]), values] }))
  }

  function updateItem<K extends keyof OrganizationalKnowledge>(
    key: K,
    index: number,
    values: OrganizationalKnowledge[K] extends Array<infer I> ? I : never
  ) {
    setData((d) => {
      const arr = [...(d[key] as any[])]
      arr[index] = values
      return { ...d, [key]: arr }
    })
  }

  function removeItem<K extends keyof OrganizationalKnowledge>(key: K, index: number) {
    setData((d) => ({ ...d, [key]: (d[key] as any[]).filter((_: any, i: number) => i !== index) }))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 sm:p-10">
      <div className="max-w-2xl mx-auto">

        {/* Header */}
        <div className="mb-10">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Settings
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Configure organizational context used across your workspace.
          </p>
        </div>

        <div className="space-y-5">

          {/* Company Name */}
          <Card className="border-slate-200 dark:border-slate-800 shadow-none">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <CardTitle className="text-base font-semibold text-slate-900 dark:text-white">
                    Company Name
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Your organization's display name
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {!editingCompany ? (
                <div
                  className="group flex items-center justify-between py-2.5 px-1 rounded cursor-pointer"
                  onClick={() => {
                    setCompanyDraft(data.companyName ?? '')
                    setEditingCompany(true)
                  }}
                >
                  <span className={`text-sm ${data.companyName ? 'text-slate-900 dark:text-white font-medium' : 'text-slate-400 italic'}`}>
                    {data.companyName || 'Click to add company name…'}
                  </span>
                  <Edit2 className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              ) : (
                <div className="space-y-3">
                  <Input
                    autoFocus
                    value={companyDraft}
                    placeholder="e.g. Acme Corporation"
                    onChange={(e) => setCompanyDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setData({ ...data, companyName: companyDraft })
                        setEditingCompany(false)
                      }
                      if (e.key === 'Escape') setEditingCompany(false)
                    }}
                    className="text-sm"
                  />
                  <div className="flex gap-2 justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditingCompany(false)}
                      className="text-slate-500 text-xs h-8"
                    >
                      <X className="w-3.5 h-3.5 mr-1" /> Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setData({ ...data, companyName: companyDraft })
                        setEditingCompany(false)
                      }}
                      className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-700 dark:hover:bg-slate-200 text-xs h-8"
                    >
                      <Check className="w-3.5 h-3.5 mr-1" /> Done
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Team Participants */}
          <GenericSection
            icon={<Users className="w-4 h-4" />}
            title="Team Participants"
            description="People in your organization referenced in meetings"
            items={data.participants}
            fields={[
              { key: 'name', label: 'Name', placeholder: 'Jane Smith', required: true },
              { key: 'role', label: 'Role', placeholder: 'Product Manager', required: true },
              { key: 'email', label: 'Email', placeholder: 'jane@company.com', required: false },
            ]}
            displayPrimary={(p) => p.name}
            displayBadge={(p) => p.role || undefined}
            displaySecondary={(p) => p.email || ''}
            onAdd={(v) => addItem('participants', v as any)}
            onUpdate={(i, v) => updateItem('participants', i, v as any)}
            onRemove={(i) => removeItem('participants', i)}
          />

          {/* Policies */}
          <GenericSection
            icon={<ShieldCheck className="w-4 h-4" />}
            title="Organizational Policies"
            description="Guidelines and rules that apply to your team"
            items={data.policies}
            fields={[
              { key: 'title', label: 'Title', placeholder: 'Remote Work Policy', required: true },
              { key: 'description', label: 'Description', placeholder: 'Describe the policy…', required: true },
            ]}
            displayPrimary={(p) => p.title}
            displaySecondary={(p) => p.description}
            onAdd={(v) => addItem('policies', v as any)}
            onUpdate={(i, v) => updateItem('policies', i, v as any)}
            onRemove={(i) => removeItem('policies', i)}
          />

          {/* Projects */}
          <GenericSection
            icon={<FolderKanban className="w-4 h-4" />}
            title="Projects"
            description="Active projects referenced in your workspace"
            items={data.projects}
            fields={[
              { key: 'name', label: 'Project Name', placeholder: 'Phoenix Redesign', required: true },
              { key: 'description', label: 'Description', placeholder: 'Brief overview…', required: true },
            ]}
            displayPrimary={(p) => p.name}
            displaySecondary={(p) => p.description}
            onAdd={(v) => addItem('projects', v as any)}
            onUpdate={(i, v) => updateItem('projects', i, v as any)}
            onRemove={(i) => removeItem('projects', i)}
          />

          {/* Definitions */}
          <GenericSection
            icon={<BookOpen className="w-4 h-4" />}
            title="Terminology & Definitions"
            description="Company-specific terms and acronyms"
            items={data.definitions}
            fields={[
              { key: 'term', label: 'Term', placeholder: 'e.g. OKR', required: true },
              { key: 'meaning', label: 'Definition', placeholder: 'Objectives & Key Results…', required: true },
            ]}
            displayPrimary={(d) => d.term}
            displaySecondary={(d) => d.meaning}
            onAdd={(v) => addItem('definitions', v as any)}
            onUpdate={(i, v) => updateItem('definitions', i, v as any)}
            onRemove={(i) => removeItem('definitions', i)}
          />

        </div>

        {/* Save */}
        <div className="mt-8 flex justify-end">
          <Button
            onClick={handleSave}
            disabled={saving}
            className="gap-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-700 dark:hover:bg-slate-200 px-6 transition-all"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving…
              </>
            ) : savedOnce ? (
              <>
                <Check className="w-4 h-4" />
                Saved
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Changes
              </>
            )}
          </Button>
        </div>

      </div>
    </div>
  )
}

export default SettingsPage