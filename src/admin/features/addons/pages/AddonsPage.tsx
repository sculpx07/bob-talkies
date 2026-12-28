import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Tabs } from '@/admin/components/ui'
import { useAddonCategories } from '../api'
import { AddonsTable } from '../components/AddonsTable'
import { CategoriesTab } from '../components/CategoriesTab'

export default function AddonsPage() {
  const [params, setParams] = useSearchParams()
  const categories = useAddonCategories()
  const tab = params.get('tab') ?? 'addons'

  return (
    <>
      <PageHeader title="Add-ons & cakes" description="Extras customers add to a booking: cakes and their sizes, effects, decor, flowers, gifts, photography. “Home page” picks what the home page shows; with nothing picked, it shows everything." />
      <Tabs
        className="[&>[role=tablist]]:w-fit [&>[role=tablist]]:max-w-full [&>[role=tablist]]:gap-1 [&>[role=tablist]]:rounded-full [&>[role=tablist]]:border-0 [&>[role=tablist]]:bg-slate-100/80 [&>[role=tablist]]:p-1 [&_[role=tab]]:mb-0 [&_[role=tab]]:rounded-full [&_[role=tab]]:border-0 [&_[role=tab]]:px-5 [&_[role=tab]]:py-2 [&_[role=tab]]:text-[13px] [&_[role=tab]]:font-semibold [&_[role=tab]]:transition-all [&_[role=tab][data-state=active]]:bg-white [&_[role=tab][data-state=active]]:text-violet-700 [&_[role=tab][data-state=active]]:shadow-[0_2px_8px_-2px_rgba(15,23,42,0.18)] [&>[role=tabpanel]]:pt-6"
        value={tab}
        onValueChange={(value) => setParams(value === 'addons' ? {} : { tab: value }, { replace: true })}
        items={[
          { value: 'addons', label: 'Add-ons', content: <AddonsTable /> },
          { value: 'categories', label: 'Categories', count: categories.data?.length, content: <CategoriesTab /> },
        ]}
      />
    </>
  )
}
