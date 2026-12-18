import { Screen } from '../../screens/Screen.tsx';
import { Empty, Header } from '../../ui';

export default function Fit() {
  return (
    <Screen>{() => (
      <>
        <Header kicker="Fit" title="Coming next." />
        <Empty icon="ruler" title="Being rebuilt" body="Measurements, fit check and brand sizes arrive in the next phase." />
      </>
    )}</Screen>
  );
}
