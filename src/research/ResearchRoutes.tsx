import { Route, Routes } from 'react-router-dom'
import { ResearcherConsole } from './ResearcherConsole'
import { TaskPage } from './TaskPage'

export default function ResearchRoutes() {
  return (
    <Routes>
      <Route index element={<ResearcherConsole />} />
      <Route path="task/:assignmentId/:taskId" element={<TaskPage />} />
    </Routes>
  )
}
