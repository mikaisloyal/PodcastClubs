import { Link } from 'react-router-dom';
import { Card, PageTitle } from '../components/ui';

export default function NotFound() {
  return (
    <>
      <PageTitle>Page not found</PageTitle>
      <Card><p>That page doesn't exist. <Link to="/clubs">Back to My Clubs</Link></p></Card>
    </>
  );
}
