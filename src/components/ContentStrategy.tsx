
import { Customer } from '@/types/customer';
import ContentStrategyContainer from './strategy/ContentStrategyContainer';

interface ContentStrategyProps {
  customer: Customer;
  onUpdate: () => void;
}

const ContentStrategy = ({ customer, onUpdate }: ContentStrategyProps) => {
  return <ContentStrategyContainer customer={customer} onUpdate={onUpdate} />;
};

export default ContentStrategy;
