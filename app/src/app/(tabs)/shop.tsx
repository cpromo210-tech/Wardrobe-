import { Screen } from '../../screens/Screen.tsx';
import { Empty, Header } from '../../ui';

export default function Shop() {
  return (
    <Screen>{() => (
      <>
        <Header kicker="Shop" title="Coming next." />
        <Empty icon="bag" title="Being rebuilt" body="Next buy, wishlist and basics arrive in the next phase." />
      </>
    )}</Screen>
  );
}
