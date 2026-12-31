import {Navigate} from 'react-router-dom'
import {ROUTES} from '../../../routes'
// The former mock gateway claimed connections and exposed a fake live key.
// All exchange workflows now use the shared integration studio.
export function APIGateway(){return <Navigate to={ROUTES.app.integrations} replace/>}
